import { z } from 'zod';
import { citySchema } from './security';

const text = z.string().max(10000);
const section = z.record(z.string().max(80), text);
const entries = z.array(section).max(200);
export const profileChangesSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(), surname: z.string().trim().min(1).max(80).optional(),
  fatherName: text.optional(), motherName: text.optional(), birthLocation: text.optional(),
  birthDate: z.string().regex(/^(?:\d{4}-\d{2}-\d{2})?$/).optional(), gender: z.enum(['Male','Female']).optional(),
  address: text.optional(), mobileWhatsapp: z.string().max(40).optional(), nationalId: z.string().max(80).optional(),
  photo: z.string().max(500000).refine(value => !value || /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value) || /^https:\/\/images\.unsplash\.com\//.test(value), 'Choose a supported image.').optional(),
  executiveBiography: text.optional(), leadershipQuote: text.optional(), leadershipRoleModel: text.optional(),
  leadershipPhilosophy: section.optional(), education: section.optional(), trainingCourses: entries.optional(),
  workExperiences: entries.optional(), leadershipExperiences: entries.optional(), personalIdentity: section.optional(),
  personalReflection: section.optional(), closedPersonalReflection: section.optional(), spiritualGrowth: section.optional(),
  strategicAspect: section.optional(), acquiredExperiences: section.optional(), teamPerformance: section.optional(),
  churchOrMinistry: text.optional(), assignedMinistry: text.optional(), city: citySchema.optional(),
  group: z.string().max(80).optional(), cohort: z.string().max(100).optional(), assignedCenter: z.string().max(100).optional(),
  assignedProfileIds: z.array(z.string().uuid()).max(200).optional(), assessments: section.optional(),
  personalLeadershipEvaluation: section.optional(), privateAdminNotes: z.object({adminNotesAndEvaluation:text.optional(),trainersNotes:text.optional()}).strict().optional(),
  performanceMetrics: section.optional(),
  leaderOfTheMonthBadges: z.array(z.object({id:text,city:text,monthYear:text,isCurrent:z.boolean(),citation:text.optional()}).strict()).max(200).optional(),
  isCurrentLeaderOfTheMonth: z.boolean().optional(),
}).strict();
