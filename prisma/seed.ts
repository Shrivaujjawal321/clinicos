import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import path from "node:path";

const url = `file:${path.join(process.cwd(), "prisma", "dev.db")}`;
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Clean existing data
  await prisma.bill.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.clinic.deleteMany();

  // Create clinic
  const clinic = await prisma.clinic.create({
    data: {
      id: "clinic-001",
      name: "HealthFirst Clinic",
      address: "123 Medical Avenue, Healthcare District, Mumbai 400001",
      phone: "+91 22 2345 6789",
      email: "info@healthfirstclinic.com",
    },
  });

  // Create users
  const hashedPassword = await bcrypt.hash("password123", 10);

  const adminUser = await prisma.user.create({
    data: {
      id: "user-admin",
      email: "admin@clinicos.com",
      name: "Admin User",
      password: hashedPassword,
      role: "admin",
      clinicId: clinic.id,
    },
  });

  const doctorUser = await prisma.user.create({
    data: {
      id: "user-doctor",
      email: "doctor@clinicos.com",
      name: "Dr. Sarah Smith",
      password: hashedPassword,
      role: "doctor",
      clinicId: clinic.id,
    },
  });

  await prisma.user.create({
    data: {
      id: "user-receptionist",
      email: "reception@clinicos.com",
      name: "Priya Sharma",
      password: hashedPassword,
      role: "receptionist",
      clinicId: clinic.id,
    },
  });

  // Create doctors
  const drSarah = await prisma.doctor.create({
    data: {
      id: "doctor-001",
      name: "Dr. Sarah Smith",
      specialization: "General Physician",
      qualification: "MBBS, MD",
      phone: "+91 98765 43210",
      consultationFee: 500,
      userId: doctorUser.id,
      clinicId: clinic.id,
    },
  });

  const drRaj = await prisma.doctor.create({
    data: {
      id: "doctor-002",
      name: "Dr. Raj Patel",
      specialization: "Pediatrician",
      qualification: "MBBS, DCH",
      phone: "+91 98765 43211",
      consultationFee: 600,
      clinicId: clinic.id,
    },
  });

  // Create 20 patients
  const patientData = [
    { name: "Amit Kumar", age: 35, gender: "Male", phone: "9876500001", bloodGroup: "A+", email: "amit@email.com", address: "Andheri West, Mumbai" },
    { name: "Sunita Devi", age: 45, gender: "Female", phone: "9876500002", bloodGroup: "B+", email: "sunita@email.com", address: "Bandra, Mumbai" },
    { name: "Rohan Mehta", age: 28, gender: "Male", phone: "9876500003", bloodGroup: "O+", email: "rohan@email.com", address: "Juhu, Mumbai" },
    { name: "Priya Singh", age: 32, gender: "Female", phone: "9876500004", bloodGroup: "AB+", email: "priya@email.com", address: "Dadar, Mumbai" },
    { name: "Vikram Sharma", age: 55, gender: "Male", phone: "9876500005", bloodGroup: "A-", email: "vikram@email.com", address: "Thane, Mumbai" },
    { name: "Anita Gupta", age: 62, gender: "Female", phone: "9876500006", bloodGroup: "B-", email: "anita@email.com", address: "Powai, Mumbai" },
    { name: "Rahul Verma", age: 8, gender: "Male", phone: "9876500007", bloodGroup: "O+", address: "Colaba, Mumbai" },
    { name: "Meera Joshi", age: 25, gender: "Female", phone: "9876500008", bloodGroup: "A+", email: "meera@email.com", address: "Worli, Mumbai" },
    { name: "Suresh Patil", age: 48, gender: "Male", phone: "9876500009", bloodGroup: "B+", address: "Borivali, Mumbai" },
    { name: "Kavita Rao", age: 38, gender: "Female", phone: "9876500010", bloodGroup: "AB-", email: "kavita@email.com", address: "Malad, Mumbai" },
    { name: "Deepak Nair", age: 42, gender: "Male", phone: "9876500011", bloodGroup: "O-", address: "Kandivali, Mumbai" },
    { name: "Lakshmi Iyer", age: 70, gender: "Female", phone: "9876500012", bloodGroup: "A+", address: "Goregaon, Mumbai" },
    { name: "Arjun Reddy", age: 5, gender: "Male", phone: "9876500013", bloodGroup: "B+", address: "Versova, Mumbai" },
    { name: "Neha Kapoor", age: 29, gender: "Female", phone: "9876500014", bloodGroup: "O+", email: "neha@email.com", address: "Chembur, Mumbai" },
    { name: "Rajesh Khanna", age: 52, gender: "Male", phone: "9876500015", bloodGroup: "AB+", address: "Kurla, Mumbai" },
    { name: "Sita Ram", age: 65, gender: "Female", phone: "9876500016", bloodGroup: "A-", address: "Ghatkopar, Mumbai" },
    { name: "Mohit Agarwal", age: 19, gender: "Male", phone: "9876500017", bloodGroup: "B-", email: "mohit@email.com", address: "Vikhroli, Mumbai" },
    { name: "Anjali Desai", age: 33, gender: "Female", phone: "9876500018", bloodGroup: "O+", email: "anjali@email.com", address: "Mulund, Mumbai" },
    { name: "Karan Malhotra", age: 75, gender: "Male", phone: "9876500019", bloodGroup: "A+", address: "Airoli, Navi Mumbai" },
    { name: "Divya Pillai", age: 22, gender: "Female", phone: "9876500020", bloodGroup: "B+", email: "divya@email.com", address: "Vashi, Navi Mumbai" },
  ];

  const patients: Array<{ id: string; name: string }> = [];
  for (let i = 0; i < patientData.length; i++) {
    const p = await prisma.patient.create({
      data: {
        id: `patient-${String(i + 1).padStart(3, "0")}`,
        ...patientData[i],
        allergies: i % 4 === 0 ? "Penicillin" : i % 4 === 1 ? "Dust, Pollen" : null,
        medicalHistory: i % 3 === 0 ? "Diabetes" : i % 3 === 1 ? "Hypertension" : null,
        clinicId: clinic.id,
      },
    });
    patients.push(p);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Create 8 appointments for today
  const todayAppointments = [];
  const todayStatuses = ["completed", "completed", "completed", "in_consultation", "waiting", "waiting", "waiting", "waiting"];
  const todayTimeSlots = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];

  for (let i = 0; i < 8; i++) {
    const apt = await prisma.appointment.create({
      data: {
        id: `apt-today-${i + 1}`,
        tokenNumber: i + 1,
        date: today,
        timeSlot: todayTimeSlots[i],
        status: todayStatuses[i],
        type: i % 3 === 0 ? "follow_up" : "consultation",
        patientId: patients[i].id,
        doctorId: i % 2 === 0 ? drSarah.id : drRaj.id,
        clinicId: clinic.id,
        notes: i === 3 ? "Follow-up for fever" : null,
      },
    });
    todayAppointments.push(apt);
  }

  // Create 7 past appointments (completed)
  const pastAppointments = [];
  for (let i = 0; i < 7; i++) {
    const pastDate = new Date(today);
    pastDate.setDate(pastDate.getDate() - (i + 1));
    const apt = await prisma.appointment.create({
      data: {
        id: `apt-past-${i + 1}`,
        tokenNumber: i + 1,
        date: pastDate,
        timeSlot: `${9 + i}:00`,
        status: "completed",
        type: i % 2 === 0 ? "consultation" : "follow_up",
        patientId: patients[8 + i].id,
        doctorId: i % 2 === 0 ? drSarah.id : drRaj.id,
        clinicId: clinic.id,
      },
    });
    pastAppointments.push(apt);
  }

  // Create prescriptions for completed appointments
  const medicineTemplates = [
    [
      { name: "Paracetamol", dosage: "500mg", frequency: "Thrice daily after meals", duration: "5 days", instructions: "Take with water" },
      { name: "Cetirizine", dosage: "10mg", frequency: "Once daily at night", duration: "7 days", instructions: "" },
    ],
    [
      { name: "Amoxicillin", dosage: "250mg", frequency: "Twice daily after meals", duration: "7 days", instructions: "Complete the full course" },
      { name: "Pantoprazole", dosage: "40mg", frequency: "Once daily before breakfast", duration: "14 days", instructions: "Take 30 min before food" },
    ],
    [
      { name: "Azithromycin", dosage: "500mg", frequency: "Once daily", duration: "3 days", instructions: "Take on empty stomach" },
    ],
    [
      { name: "Metformin", dosage: "500mg", frequency: "Twice daily after meals", duration: "30 days", instructions: "Monitor blood sugar" },
      { name: "Vitamin D3", dosage: "60000 IU", frequency: "Once weekly", duration: "8 weeks", instructions: "Take with fatty meal" },
      { name: "Calcium", dosage: "500mg", frequency: "Once daily", duration: "30 days", instructions: "" },
    ],
  ];

  const diagnoses = [
    "Upper Respiratory Tract Infection",
    "Viral Fever with Body Ache",
    "Acute Pharyngitis",
    "Type 2 Diabetes Mellitus - Follow up",
    "Allergic Rhinitis",
    "Gastroesophageal Reflux Disease",
    "Urinary Tract Infection",
    "Iron Deficiency Anemia",
  ];

  // Prescriptions for first 3 completed today appointments
  for (let i = 0; i < 3; i++) {
    const followUp = new Date(today);
    followUp.setDate(followUp.getDate() + 7 + i * 3);
    await prisma.prescription.create({
      data: {
        id: `rx-today-${i + 1}`,
        diagnosis: diagnoses[i],
        medicines: JSON.stringify(medicineTemplates[i % medicineTemplates.length]),
        instructions: "Rest well. Drink plenty of fluids. Avoid cold foods.",
        followUpDate: followUp,
        appointmentId: todayAppointments[i].id,
        patientId: patients[i].id,
        doctorId: i % 2 === 0 ? drSarah.id : drRaj.id,
      },
    });
  }

  // Prescriptions for 5 past appointments
  for (let i = 0; i < 5; i++) {
    await prisma.prescription.create({
      data: {
        id: `rx-past-${i + 1}`,
        diagnosis: diagnoses[3 + i],
        medicines: JSON.stringify(medicineTemplates[(i + 1) % medicineTemplates.length]),
        instructions: i % 2 === 0 ? "Follow up if symptoms persist." : "Maintain a healthy diet and exercise regularly.",
        followUpDate: i % 2 === 0 ? new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000) : null,
        appointmentId: pastAppointments[i].id,
        patientId: patients[8 + i].id,
        doctorId: i % 2 === 0 ? drSarah.id : drRaj.id,
      },
    });
  }

  // Create 10 bills
  const billStatuses = ["paid", "paid", "paid", "paid", "paid", "paid", "pending", "pending", "pending", "pending"];
  const paymentMethods = ["Cash", "Card", "UPI", "Cash", "Card", "UPI", null, null, null, null];

  for (let i = 0; i < 10; i++) {
    const consultationFee = i % 2 === 0 ? 500 : 600;
    const additionalItems = i % 3 === 0 ? [
      { description: "Consultation Fee", amount: consultationFee },
      { description: "Blood Test - CBC", amount: 350 },
      { description: "X-Ray Chest", amount: 800 },
    ] : i % 3 === 1 ? [
      { description: "Consultation Fee", amount: consultationFee },
      { description: "ECG", amount: 500 },
    ] : [
      { description: "Consultation Fee", amount: consultationFee },
    ];

    const subtotal = additionalItems.reduce((sum, item) => sum + item.amount, 0);
    const tax = Math.round(subtotal * 0.05 * 100) / 100;
    const discount = i % 4 === 0 ? 50 : 0;
    const total = subtotal + tax - discount;

    const aptId = i < 3 ? todayAppointments[i].id : i < 8 ? pastAppointments[i - 3].id : null;
    const patientIdx = i < 3 ? i : i < 8 ? 8 + (i - 3) : 15 + (i - 8);

    await prisma.bill.create({
      data: {
        id: `bill-${String(i + 1).padStart(3, "0")}`,
        billNumber: `HFC-${String(2024001 + i)}`,
        items: JSON.stringify(additionalItems),
        subtotal,
        tax,
        discount,
        total,
        status: billStatuses[i],
        paymentMethod: paymentMethods[i],
        appointmentId: aptId,
        patientId: patients[patientIdx].id,
        clinicId: clinic.id,
      },
    });
  }

  console.log("Seed data created successfully!");
  console.log("---");
  console.log("Demo accounts:");
  console.log("  Admin:        admin@clinicos.com / password123");
  console.log("  Doctor:       doctor@clinicos.com / password123");
  console.log("  Receptionist: reception@clinicos.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
