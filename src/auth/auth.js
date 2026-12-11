import mentorsData from "../data/mentors.json";
import studentsData from "../data/students.json";

export const ROLE_HOME_PATH = {
  student: "/student/my-week",
  mentor: "/mentor",
  counsellor: "/counsellor",
};

const ROLE_PASSWORDS = {
  student: "student123",
  mentor: "mentor123",
  counsellor: "counsellor123",
};

const COUNSELLOR_ACCOUNT = {
  role: "counsellor",
  id: "COUNSELLOR-01",
  name: "Dr. Meera Nair",
  email: "counsellor@drishti.edu",
  subtitle: "Campus Counselling Cell",
};

function buildMentorEmail(name) {
  const cleaned = String(name || "")
    .replace(/^(mr\.|mrs\.|ms\.|dr\.|prof\.)\s+/i, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return "mentor@drishti.edu";
  return `${cleaned.join(".")}@drishti.edu`;
}

function buildStudentEmail(student) {
  if (student.id === "DEMO-017") return "priya@drishti.edu";
  const parts = String(student.name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return `${student.id.toLowerCase()}@drishti.edu`;
  return `${parts.join(".")}.${student.id.toLowerCase()}@drishti.edu`;
}

export const DEMO_CREDENTIALS = [
  {
    role: "student",
    roleLabel: "Student",
    name: "Priya Reddy",
    id: "DEMO-017",
    email: "priya@drishti.edu",
    password: ROLE_PASSWORDS.student,
    note: "Also accepts any student ID (DEMO-001 to DEMO-200)",
  },
  {
    role: "mentor",
    roleLabel: "Mentor",
    name: "Mrs. Lakshmi Rao",
    id: "M01",
    email: "lakshmi.rao@drishti.edu",
    password: ROLE_PASSWORDS.mentor,
    note: "Also accepts mentors M01 to M05",
  },
  {
    role: "counsellor",
    roleLabel: "Counsellor",
    name: COUNSELLOR_ACCOUNT.name,
    id: COUNSELLOR_ACCOUNT.id,
    email: COUNSELLOR_ACCOUNT.email,
    password: ROLE_PASSWORDS.counsellor,
    note: "Accesses priority crisis queue, referrals & cohort overview",
  },
];

function toStudentUser(student) {
  return {
    role: "student",
    id: student.id,
    name: student.name,
    email: buildStudentEmail(student),
    subtitle: `${student.branch} · Year ${student.year} · Sec ${student.section}`,
    mentorId: student.mentorId,
  };
}

function toMentorUser(mentor) {
  return {
    role: "mentor",
    id: mentor.id,
    name: mentor.name,
    email: buildMentorEmail(mentor.name),
    subtitle: `Faculty Mentor · ${mentor.department}`,
    department: mentor.department,
  };
}

/**
 * Validates credentials against the simulated prototype directory.
 */
export function authenticateUser(identifier, password) {
  const normalizedId = String(identifier || "").trim().toLowerCase();
  const rawPassword = String(password || "");

  if (!normalizedId || !rawPassword) {
    return {
      ok: false,
      error: "Please enter both your ID or email and password.",
    };
  }

  // 1. Counsellor check
  if (
    normalizedId === COUNSELLOR_ACCOUNT.id.toLowerCase() ||
    normalizedId === COUNSELLOR_ACCOUNT.email.toLowerCase()
  ) {
    if (rawPassword !== ROLE_PASSWORDS.counsellor) {
      return { ok: false, error: "Incorrect password for counsellor account." };
    }
    return { ok: true, user: COUNSELLOR_ACCOUNT };
  }

  // 2. Mentor check
  const matchedMentor = mentorsData.find((m) => {
    const email = buildMentorEmail(m.name).toLowerCase();
    return m.id.toLowerCase() === normalizedId || email === normalizedId;
  });
  if (matchedMentor) {
    if (rawPassword !== ROLE_PASSWORDS.mentor) {
      return { ok: false, error: "Incorrect password for mentor account." };
    }
    return { ok: true, user: toMentorUser(matchedMentor) };
  }

  // 3. Student check
  const matchedStudent = studentsData.find((s) => {
    const email = buildStudentEmail(s).toLowerCase();
    const idEmail = `${s.id.toLowerCase()}@drishti.edu`;
    return (
      s.id.toLowerCase() === normalizedId ||
      email === normalizedId ||
      idEmail === normalizedId
    );
  });
  if (matchedStudent) {
    if (rawPassword !== ROLE_PASSWORDS.student) {
      return { ok: false, error: "Incorrect password for student account." };
    }
    return { ok: true, user: toStudentUser(matchedStudent) };
  }

  return {
    ok: false,
    error:
      "Account not found. Try one of the demo credentials listed on this page.",
  };
}
