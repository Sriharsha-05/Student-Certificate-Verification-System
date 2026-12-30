import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';

export async function seedInitialAccounts(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'registrar@stanford-demo.edu';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, env.BCRYPT_ROUNDS);
    await User.create({
      fullName: 'Dr. Eleanor Vance (University Registrar)',
      email: adminEmail.toLowerCase(),
      passwordHash,
      role: 'ADMIN',
      institution: 'Stanford Institute of Technology',
      department: 'Office of Academic Records',
    });
    console.log(`[SEED] Created demo ADMIN account: ${adminEmail}`);
  }

  const studentEmail = process.env.SEED_STUDENT_EMAIL || 'aarav.sharma@student.edu';
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || 'Student@12345';
  const existingStudent = await User.findOne({ email: studentEmail.toLowerCase() });
  if (!existingStudent) {
    const passwordHash = await bcrypt.hash(studentPassword, env.BCRYPT_ROUNDS);
    await User.create({
      fullName: 'Aarav Sharma',
      email: studentEmail.toLowerCase(),
      passwordHash,
      role: 'STUDENT',
      studentId: 'STU-2025-1042',
      institution: 'Stanford Institute of Technology',
      department: 'Computer Science & Engineering',
    });
    console.log(`[SEED] Created demo STUDENT account: ${studentEmail}`);
  }

  const verifierEmail = process.env.SEED_VERIFIER_EMAIL || 'hr.verify@techcorp.io';
  const verifierPassword = process.env.SEED_VERIFIER_PASSWORD || 'Verifier@12345';
  const existingVerifier = await User.findOne({ email: verifierEmail.toLowerCase() });
  if (!existingVerifier) {
    const passwordHash = await bcrypt.hash(verifierPassword, env.BCRYPT_ROUNDS);
    await User.create({
      fullName: 'TechCorp Global Talent Verification',
      email: verifierEmail.toLowerCase(),
      passwordHash,
      role: 'VERIFIER',
      institution: 'TechCorp Global Inc.',
    });
    console.log(`[SEED] Created demo VERIFIER account: ${verifierEmail}`);
  }
}

if (require.main === module) {
  (async () => {
    await connectDatabase();
    await seedInitialAccounts();
    await disconnectDatabase();
    process.exit(0);
  })().catch((err) => {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  });
}
