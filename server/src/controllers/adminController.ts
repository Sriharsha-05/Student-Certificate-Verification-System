import { Request, Response } from 'express';
import { Certificate } from '../models/Certificate';
import { TransactionLog } from '../models/TransactionLog';
import { User } from '../models/User';
import { VerificationLog } from '../models/VerificationLog';
import { blockchainService } from '../services/blockchainService';
import { getGatewayUrl } from '../services/ipfsService';
import { generateVerificationUrl } from '../services/qrService';
import { sendSuccess } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { escapeRegex } from '../utils/sanitize';

export const getDashboardAnalytics = asyncHandler(async (_req: Request, res: Response) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalCertificates,
    activeCertificates,
    revokedCertificates,
    totalVerifications,
    authenticVerifications,
    registeredStudents,
    registeredVerifiers,
    recentTransactions,
    monthlyIssuanceRaw,
    monthlyVerificationsRaw,
    chainStatus,
  ] = await Promise.all([
    Certificate.countDocuments(),
    Certificate.countDocuments({ status: 'ACTIVE' }),
    Certificate.countDocuments({ status: 'REVOKED' }),
    VerificationLog.countDocuments(),
    VerificationLog.countDocuments({ outcome: 'VERIFIED' }),
    User.countDocuments({ role: 'STUDENT' }),
    User.countDocuments({ role: 'VERIFIER' }),
    TransactionLog.find().sort({ createdAt: -1 }).limit(8),
    Certificate.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    VerificationLog.aggregate([
      { $match: { verifiedAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$verifiedAt' },
            month: { $month: '$verifiedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    blockchainService.getHealthStatus(),
  ]);

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const issuanceSeries: { label: string; issued: number; verified: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const yr = d.getFullYear();
    const mo = d.getMonth() + 1;
    const issuedEntry = monthlyIssuanceRaw.find((x) => x._id.year === yr && x._id.month === mo);
    const verifiedEntry = monthlyVerificationsRaw.find(
      (x) => x._id.year === yr && x._id.month === mo,
    );
    issuanceSeries.push({
      label: `${monthNames[mo - 1]} ${String(yr).slice(-2)}`,
      issued: issuedEntry?.count ?? 0,
      verified: verifiedEntry?.count ?? 0,
    });
  }

  sendSuccess(res, 200, 'Admin analytics retrieved', {
    metrics: {
      totalCertificates,
      activeCertificates,
      revokedCertificates,
      totalVerifications,
      authenticVerifications,
      registeredStudents,
      registeredVerifiers,
    },
    issuanceSeries,
    recentTransactions,
    blockchain: chainStatus,
  });
});

export const listAdminCertificates = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
  const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';

  const filter: Record<string, unknown> = {};
  if (status === 'ACTIVE' || status === 'REVOKED') {
    filter.status = status;
  }
  if (department) {
    filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { certificateId: safeRegex },
      { studentFullName: safeRegex },
      { studentId: safeRegex },
      { degreeCourse: safeRegex },
      { universityName: safeRegex },
    ];
  }

  const [certificates, total] = await Promise.all([
    Certificate.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Certificate.countDocuments(filter),
  ]);

  const enriched = certificates.map((cert) => ({
    ...cert.toObject(),
    ipfsGatewayUrl: getGatewayUrl(cert.ipfsCID),
    verificationUrl: generateVerificationUrl(cert.certificateId),
  }));

  sendSuccess(res, 200, 'Certificates listed', {
    certificates: enriched,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const listStudents = asyncHandler(async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const filter: Record<string, unknown> = { role: 'STUDENT' };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { fullName: safeRegex },
      { email: safeRegex },
      { studentId: safeRegex },
      { department: safeRegex },
    ];
  }

  const students = await User.find(filter).sort({ createdAt: -1 }).limit(100);
  const studentIds = students.map((s) => s._id);
  const studentIdStrings = students.map((s) => s.studentId).filter(Boolean) as string[];
  const studentEmails = students.map((s) => s.email);

  const certs = await Certificate.find({
    $or: [
      { studentUser: { $in: studentIds } },
      ...(studentIdStrings.length ? [{ studentId: { $in: studentIdStrings } }] : []),
      ...(studentEmails.length ? [{ studentEmail: { $in: studentEmails } }] : []),
    ],
  }).select('studentUser studentId studentEmail status');

  const enrichedStudents = students.map((student) => {
    const matching = certs.filter(
      (c) =>
        c.studentUser?.toString() === student._id.toString() ||
        (student.studentId && c.studentId === student.studentId) ||
        c.studentEmail === student.email,
    );
    return {
      id: student._id.toString(),
      fullName: student.fullName,
      email: student.email,
      studentId: student.studentId,
      institution: student.institution,
      department: student.department,
      createdAt: student.createdAt,
      totalCertificates: matching.length,
      activeCertificates: matching.filter((c) => c.status === 'ACTIVE').length,
      revokedCertificates: matching.filter((c) => c.status === 'REVOKED').length,
    };
  });

  sendSuccess(res, 200, 'Students retrieved', { students: enrichedStudents });
});

export const listTransactions = asyncHandler(async (req: Request, res: Response) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const transactions = await TransactionLog.find().sort({ createdAt: -1 }).limit(limit);
  sendSuccess(res, 200, 'Blockchain transaction logs retrieved', { transactions });
});
