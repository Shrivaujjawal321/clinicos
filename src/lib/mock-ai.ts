/**
 * Mock AI Clinical Assistant
 *
 * These functions simulate AI-powered clinical decision support.
 * In production, these would connect to a real ML/AI service.
 * All outputs carry educational-only disclaimers.
 */

// ── Known Drug Interaction Database (Mock) ───────────────────────────────────

interface DrugInteraction {
  drug1: string;
  drug2: string;
  severity: "high" | "moderate" | "low";
  description: string;
}

const KNOWN_INTERACTIONS: DrugInteraction[] = [
  {
    drug1: "warfarin",
    drug2: "aspirin",
    severity: "high",
    description:
      "Concurrent use increases risk of bleeding significantly. Monitor INR closely.",
  },
  {
    drug1: "metformin",
    drug2: "alcohol",
    severity: "high",
    description:
      "Risk of lactic acidosis. Advise patient to limit alcohol intake.",
  },
  {
    drug1: "lisinopril",
    drug2: "potassium",
    severity: "moderate",
    description:
      "ACE inhibitors can increase potassium levels. Monitor serum potassium.",
  },
  {
    drug1: "ibuprofen",
    drug2: "aspirin",
    severity: "moderate",
    description:
      "NSAIDs can reduce the antiplatelet effect of aspirin. Increased GI bleeding risk.",
  },
  {
    drug1: "simvastatin",
    drug2: "amlodipine",
    severity: "moderate",
    description:
      "Amlodipine increases simvastatin levels. Do not exceed simvastatin 20mg/day.",
  },
  {
    drug1: "metronidazole",
    drug2: "alcohol",
    severity: "high",
    description:
      "Disulfiram-like reaction: severe nausea, vomiting, flushing. Avoid alcohol during treatment.",
  },
  {
    drug1: "ciprofloxacin",
    drug2: "antacid",
    severity: "moderate",
    description:
      "Antacids reduce absorption of ciprofloxacin. Take ciprofloxacin 2 hours before antacid.",
  },
  {
    drug1: "amoxicillin",
    drug2: "methotrexate",
    severity: "high",
    description:
      "Amoxicillin can reduce renal clearance of methotrexate, increasing toxicity risk.",
  },
  {
    drug1: "omeprazole",
    drug2: "clopidogrel",
    severity: "high",
    description:
      "Omeprazole inhibits CYP2C19, reducing clopidogrel activation. Consider pantoprazole instead.",
  },
  {
    drug1: "fluoxetine",
    drug2: "tramadol",
    severity: "high",
    description:
      "Risk of serotonin syndrome. Monitor for agitation, hyperthermia, and tremor.",
  },
  {
    drug1: "atenolol",
    drug2: "verapamil",
    severity: "high",
    description:
      "Combined use can cause severe bradycardia and heart block. Avoid concurrent use.",
  },
  {
    drug1: "diclofenac",
    drug2: "warfarin",
    severity: "high",
    description:
      "NSAIDs increase anticoagulant effect and GI bleeding risk. Consider alternative analgesic.",
  },
  {
    drug1: "azithromycin",
    drug2: "amiodarone",
    severity: "high",
    description:
      "Both prolong QT interval. Risk of life-threatening arrhythmia.",
  },
  {
    drug1: "metformin",
    drug2: "contrast dye",
    severity: "moderate",
    description:
      "Hold metformin 48 hours before and after contrast administration. Risk of lactic acidosis.",
  },
  {
    drug1: "paracetamol",
    drug2: "alcohol",
    severity: "moderate",
    description:
      "Chronic alcohol use increases hepatotoxicity risk with paracetamol. Limit dose.",
  },
];

export interface InteractionWarning {
  drug1: string;
  drug2: string;
  severity: "high" | "moderate" | "low";
  description: string;
}

export interface InteractionCheckResult {
  hasInteractions: boolean;
  warnings: InteractionWarning[];
  checkedAt: string;
  disclaimer: string;
}

/**
 * Check for potential drug interactions from a list of medicine names.
 */
export function checkDrugInteractions(
  medicines: string[]
): InteractionCheckResult {
  const normalised = medicines.map((m) => m.toLowerCase().trim());
  const warnings: InteractionWarning[] = [];

  for (let i = 0; i < normalised.length; i++) {
    for (let j = i + 1; j < normalised.length; j++) {
      for (const interaction of KNOWN_INTERACTIONS) {
        const d1 = interaction.drug1.toLowerCase();
        const d2 = interaction.drug2.toLowerCase();
        if (
          (normalised[i].includes(d1) && normalised[j].includes(d2)) ||
          (normalised[i].includes(d2) && normalised[j].includes(d1))
        ) {
          warnings.push({
            drug1: medicines[i],
            drug2: medicines[j],
            severity: interaction.severity,
            description: interaction.description,
          });
        }
      }
    }
  }

  // Sort by severity: high first
  const severityOrder = { high: 0, moderate: 1, low: 2 };
  warnings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return {
    hasInteractions: warnings.length > 0,
    warnings,
    checkedAt: new Date().toISOString(),
    disclaimer:
      "This is an automated screening tool for educational purposes only. Always verify interactions with a qualified pharmacist or clinical reference database before making treatment decisions.",
  };
}

// ── Symptom-based Diagnosis Suggestion (Mock) ────────────────────────────────

interface DiagnosisSuggestion {
  condition: string;
  confidence: "high" | "moderate" | "low";
  matchedSymptoms: string[];
  recommendation: string;
}

interface SymptomConditionMap {
  condition: string;
  symptoms: string[];
  recommendation: string;
}

const SYMPTOM_CONDITIONS: SymptomConditionMap[] = [
  {
    condition: "Common Cold / Upper Respiratory Infection",
    symptoms: ["cough", "cold", "runny nose", "sneeze", "sore throat", "nasal congestion", "fever"],
    recommendation: "Symptomatic treatment. Rest and hydration. Antipyretics if febrile.",
  },
  {
    condition: "Influenza",
    symptoms: ["fever", "body ache", "headache", "fatigue", "chills", "cough", "muscle pain"],
    recommendation: "Consider oseltamivir if within 48 hours of onset. Supportive care.",
  },
  {
    condition: "Acute Gastroenteritis",
    symptoms: ["diarrhea", "vomiting", "nausea", "abdominal pain", "stomach ache", "loose stool", "dehydration"],
    recommendation: "ORS and fluid replacement. Anti-emetics if needed. Monitor hydration.",
  },
  {
    condition: "Migraine",
    symptoms: ["headache", "nausea", "light sensitivity", "aura", "throbbing pain", "photophobia"],
    recommendation: "Triptans for acute attack. Preventive therapy if frequent. Identify triggers.",
  },
  {
    condition: "Urinary Tract Infection",
    symptoms: ["burning urination", "frequent urination", "urgency", "pelvic pain", "cloudy urine", "dysuria"],
    recommendation: "Urine culture and sensitivity. Empirical antibiotics. Increase fluid intake.",
  },
  {
    condition: "Allergic Rhinitis",
    symptoms: ["sneezing", "itchy eyes", "runny nose", "watery eyes", "nasal congestion", "itching"],
    recommendation: "Antihistamines. Nasal corticosteroid sprays. Allergen avoidance.",
  },
  {
    condition: "Hypertension",
    symptoms: ["headache", "dizziness", "high blood pressure", "blurred vision", "chest pain"],
    recommendation: "Confirm with multiple readings. Lifestyle modifications. Antihypertensive therapy as appropriate.",
  },
  {
    condition: "Type 2 Diabetes Mellitus",
    symptoms: ["increased thirst", "frequent urination", "fatigue", "weight loss", "blurred vision", "slow healing"],
    recommendation: "HbA1c and fasting glucose. Lifestyle modifications. Metformin as first-line therapy.",
  },
  {
    condition: "Acute Pharyngitis",
    symptoms: ["sore throat", "difficulty swallowing", "fever", "swollen lymph nodes", "tonsil"],
    recommendation: "Rapid strep test. Antibiotics if bacterial. Symptomatic relief.",
  },
  {
    condition: "Musculoskeletal Pain",
    symptoms: ["back pain", "joint pain", "stiffness", "swelling", "limited movement", "muscle spasm"],
    recommendation: "NSAIDs, physiotherapy. Rule out red flags. X-ray if trauma suspected.",
  },
  {
    condition: "Anxiety Disorder",
    symptoms: ["anxiety", "restlessness", "palpitations", "insomnia", "sweating", "panic", "worry"],
    recommendation: "Counselling, CBT. Short-term anxiolytics if severe. Refer to psychiatrist.",
  },
  {
    condition: "Dermatitis / Eczema",
    symptoms: ["rash", "itching", "dry skin", "redness", "skin irritation", "scaling"],
    recommendation: "Topical corticosteroids. Emollients. Identify and avoid triggers.",
  },
];

export interface DiagnosisSuggestionResult {
  suggestions: DiagnosisSuggestion[];
  inputSymptoms: string[];
  disclaimer: string;
}

/**
 * Suggest possible diagnoses based on reported symptoms (educational only).
 */
export function suggestDiagnosis(symptoms: string[]): DiagnosisSuggestionResult {
  const normalised = symptoms.map((s) => s.toLowerCase().trim());
  const suggestions: DiagnosisSuggestion[] = [];

  for (const condition of SYMPTOM_CONDITIONS) {
    const matchedSymptoms: string[] = [];
    for (const symptom of normalised) {
      for (const condSymptom of condition.symptoms) {
        if (symptom.includes(condSymptom) || condSymptom.includes(symptom)) {
          matchedSymptoms.push(symptom);
          break;
        }
      }
    }

    if (matchedSymptoms.length > 0) {
      const matchRatio = matchedSymptoms.length / Math.min(normalised.length, condition.symptoms.length);
      let confidence: "high" | "moderate" | "low" = "low";
      if (matchRatio >= 0.6) confidence = "high";
      else if (matchRatio >= 0.3) confidence = "moderate";

      suggestions.push({
        condition: condition.condition,
        confidence,
        matchedSymptoms: [...new Set(matchedSymptoms)],
        recommendation: condition.recommendation,
      });
    }
  }

  // Sort by confidence
  const confidenceOrder = { high: 0, moderate: 1, low: 2 };
  suggestions.sort(
    (a, b) =>
      confidenceOrder[a.confidence] - confidenceOrder[b.confidence] ||
      b.matchedSymptoms.length - a.matchedSymptoms.length
  );

  return {
    suggestions: suggestions.slice(0, 5),
    inputSymptoms: symptoms,
    disclaimer:
      "EDUCATIONAL USE ONLY: These suggestions are generated by a rule-based system and are NOT a substitute for clinical judgement. A qualified physician must make all diagnostic decisions. Do not use this for self-diagnosis or treatment.",
  };
}

// ── Patient History Summary (Mock AI) ────────────────────────────────────────

export interface PatientHistoryInput {
  name: string;
  age: number;
  gender: string;
  bloodGroup?: string | null;
  allergies?: string | null;
  medicalHistory?: string | null;
  appointments: Array<{
    date: string;
    type: string;
    status: string;
    doctorName: string;
    diagnosis?: string | null;
    medicines?: string | null;
  }>;
  bills: Array<{
    total: number;
    status: string;
    date: string;
  }>;
}

export interface PatientSummaryResult {
  summary: string;
  keyFindings: string[];
  riskFactors: string[];
  recommendations: string[];
  visitFrequency: string;
  totalSpent: number;
  generatedAt: string;
  disclaimer: string;
}

/**
 * Generate a mock AI summary of a patient's medical history.
 */
export function generatePatientSummary(
  history: PatientHistoryInput
): PatientSummaryResult {
  const completedVisits = history.appointments.filter(
    (a) => a.status === "completed"
  );
  const noShows = history.appointments.filter((a) => a.status === "no_show");
  const totalSpent = history.bills
    .filter((b) => b.status === "paid")
    .reduce((sum, b) => sum + b.total, 0);

  // Build diagnoses list
  const diagnoses = completedVisits
    .filter((a) => a.diagnosis)
    .map((a) => a.diagnosis as string);
  const uniqueDiagnoses = [...new Set(diagnoses)];

  // Determine visit frequency
  let visitFrequency = "No visits recorded";
  if (completedVisits.length > 0) {
    const dates = completedVisits
      .map((a) => new Date(a.date).getTime())
      .sort((a, b) => a - b);
    if (dates.length >= 2) {
      const spanDays =
        (dates[dates.length - 1] - dates[0]) / (1000 * 60 * 60 * 24);
      const avgDaysBetween = spanDays / (dates.length - 1);
      if (avgDaysBetween <= 7) visitFrequency = "Very frequent (weekly)";
      else if (avgDaysBetween <= 15) visitFrequency = "Frequent (bi-weekly)";
      else if (avgDaysBetween <= 35) visitFrequency = "Regular (monthly)";
      else if (avgDaysBetween <= 100) visitFrequency = "Occasional (quarterly)";
      else visitFrequency = "Infrequent";
    } else {
      visitFrequency = "Single visit only";
    }
  }

  // Key findings
  const keyFindings: string[] = [];
  keyFindings.push(
    `${completedVisits.length} completed visit(s) out of ${history.appointments.length} total appointment(s).`
  );
  if (uniqueDiagnoses.length > 0) {
    keyFindings.push(`Diagnosed conditions: ${uniqueDiagnoses.join(", ")}.`);
  }
  if (noShows.length > 0) {
    keyFindings.push(
      `${noShows.length} no-show(s) recorded -- follow up on adherence.`
    );
  }
  if (history.allergies) {
    keyFindings.push(`Known allergies: ${history.allergies}.`);
  }
  if (history.bloodGroup) {
    keyFindings.push(`Blood group: ${history.bloodGroup}.`);
  }

  // Risk factors
  const riskFactors: string[] = [];
  if (history.age >= 60) riskFactors.push("Elderly patient (age >= 60)");
  if (history.allergies) riskFactors.push("Has documented allergies");
  if (noShows.length >= 2)
    riskFactors.push("History of missed appointments -- adherence concern");
  if (
    uniqueDiagnoses.some(
      (d) =>
        d.toLowerCase().includes("diabetes") ||
        d.toLowerCase().includes("hypertension")
    )
  )
    riskFactors.push("Chronic condition(s) requiring ongoing management");

  // Recommendations
  const recommendations: string[] = [];
  if (noShows.length > 0)
    recommendations.push(
      "Consider appointment reminder calls to reduce no-shows."
    );
  if (history.age >= 45)
    recommendations.push(
      "Annual health check-up recommended for age-appropriate screening."
    );
  if (!history.bloodGroup)
    recommendations.push("Blood group not on file -- consider recording.");
  if (completedVisits.length === 0)
    recommendations.push(
      "No completed visits yet -- ensure patient follows through on appointments."
    );
  if (uniqueDiagnoses.length > 2)
    recommendations.push(
      "Multiple diagnoses on record -- review for holistic treatment plan."
    );

  // Build summary text
  const summary = `${history.name} is a ${history.age}-year-old ${history.gender.toLowerCase()} patient${history.bloodGroup ? ` (Blood group: ${history.bloodGroup})` : ""}. ${history.allergies ? `Known allergies: ${history.allergies}. ` : ""}${history.medicalHistory ? `Medical history: ${history.medicalHistory}. ` : ""}The patient has had ${history.appointments.length} appointment(s), of which ${completedVisits.length} were completed. ${uniqueDiagnoses.length > 0 ? `Previous diagnoses include: ${uniqueDiagnoses.join(", ")}. ` : ""}${noShows.length > 0 ? `There were ${noShows.length} missed appointment(s). ` : ""}Total amount billed and paid: Rs. ${totalSpent.toLocaleString("en-IN")}.`;

  return {
    summary,
    keyFindings,
    riskFactors,
    recommendations,
    visitFrequency,
    totalSpent,
    generatedAt: new Date().toISOString(),
    disclaimer:
      "This summary is auto-generated for informational purposes only. It does not replace clinical assessment by a qualified healthcare professional.",
  };
}

// ── No-show Prediction (Mock) ────────────────────────────────────────────────

export interface AppointmentPredictionInput {
  patientAge: number;
  appointmentType: string;
  dayOfWeek: number; // 0=Sunday ... 6=Saturday
  timeSlot?: string | null;
  previousNoShows: number;
  previousCompleted: number;
  daysSinceLastVisit?: number | null;
}

export interface NoShowPrediction {
  probability: number; // 0-100
  riskLevel: "high" | "moderate" | "low";
  factors: string[];
  recommendation: string;
  disclaimer: string;
}

/**
 * Predict no-show probability based on appointment data (mock heuristic model).
 */
export function predictNoShow(
  data: AppointmentPredictionInput
): NoShowPrediction {
  let score = 10; // base probability
  const factors: string[] = [];

  // History of no-shows
  const totalPast = data.previousNoShows + data.previousCompleted;
  if (totalPast > 0) {
    const noShowRate = data.previousNoShows / totalPast;
    if (noShowRate > 0.4) {
      score += 30;
      factors.push(
        `High historical no-show rate (${Math.round(noShowRate * 100)}%)`
      );
    } else if (noShowRate > 0.2) {
      score += 15;
      factors.push(
        `Moderate historical no-show rate (${Math.round(noShowRate * 100)}%)`
      );
    } else if (data.previousNoShows > 0) {
      score += 5;
      factors.push(
        `Previous no-show(s): ${data.previousNoShows}`
      );
    }
  } else {
    score += 10;
    factors.push("New patient -- no attendance history");
  }

  // Day of week (weekends / Mondays tend to have higher no-shows)
  if (data.dayOfWeek === 0 || data.dayOfWeek === 6) {
    score += 10;
    factors.push("Weekend appointment");
  } else if (data.dayOfWeek === 1) {
    score += 5;
    factors.push("Monday appointment (historically higher no-show day)");
  }

  // Time slot effect
  if (data.timeSlot) {
    const hour = parseInt(data.timeSlot.split(":")[0], 10);
    if (!isNaN(hour)) {
      if (hour >= 16) {
        score += 8;
        factors.push("Late afternoon slot -- higher no-show risk");
      } else if (hour <= 8) {
        score += 5;
        factors.push("Early morning slot");
      }
    }
  }

  // Appointment type
  if (data.appointmentType === "follow_up") {
    score += 10;
    factors.push("Follow-up appointments have higher no-show rates");
  }

  // Time since last visit
  if (data.daysSinceLastVisit !== null && data.daysSinceLastVisit !== undefined) {
    if (data.daysSinceLastVisit > 180) {
      score += 10;
      factors.push("Last visit was over 6 months ago");
    } else if (data.daysSinceLastVisit > 90) {
      score += 5;
      factors.push("Last visit was over 3 months ago");
    }
  }

  // Age factor
  if (data.patientAge >= 18 && data.patientAge <= 30) {
    score += 5;
    factors.push("Younger adults (18-30) have slightly higher no-show rates");
  }

  // Clamp between 0-95
  score = Math.min(95, Math.max(0, score));

  let riskLevel: "high" | "moderate" | "low" = "low";
  let recommendation = "Standard appointment flow.";
  if (score >= 50) {
    riskLevel = "high";
    recommendation =
      "Send multiple reminders (SMS + call). Consider overbooking this slot. Follow up if patient misses.";
  } else if (score >= 25) {
    riskLevel = "moderate";
    recommendation =
      "Send reminder 24 hours before appointment. Consider a confirmation call.";
  } else {
    recommendation =
      "Standard reminder is sufficient. Low risk of no-show.";
  }

  return {
    probability: score,
    riskLevel,
    factors,
    recommendation,
    disclaimer:
      "This prediction is based on a simplified heuristic model for demonstration purposes. It should not be the sole factor in scheduling decisions.",
  };
}
