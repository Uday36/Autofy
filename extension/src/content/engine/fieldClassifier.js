import { FIELD_CATEGORIES } from '../../../../shared/constants.js';

const RULES = [
  {
    category: FIELD_CATEGORIES.RESUME_UPLOAD,
    confidence: 0.96,
    test: ({ type, probe }) =>
      type === 'file' && /\bresume\b|\bcv\b|curriculum\s*vitae/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.COVER_LETTER,
    confidence: 0.92,
    test: ({ probe }) => /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS,
    confidence: 0.88,
    test: ({ probe }) =>
      /\bwork\s*authori[sz]ation\b|\bsponsorship\b|\bvisa\b|\beligible\s*to\s*work\b|\brelocat|\bwilling\s+to\s+work\s+abroad\b|\bpreferred\s*location\b|\bsalary\b|\bcompensation\b|\bexpected\s*ctc\b|\bnotice\s*period\b|\bstart\s*date\b|\bavailable\s*to\s*start\b|\bhear\s*about\s*(?:us|this)\b|\bveteran\b|\bdisability\b|\beeo\b|\brace\b|\bethnicity\b|\breferral\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.OPEN_ENDED_QUESTION,
    confidence: 0.86,
    test: ({ type, probe }) =>
      (type === 'textarea' || type === 'text') &&
      /\bwhy\s+(?:should\s+we\s+hire|are\s+you\s+(?:a\s+good\s+fit|interested|applying|the\s+right)|do\s+you\s+want\s+to\s+(?:join|work)|this\s+(?:role|company|position|job))\b|\btell\s+(?:me|us)\s+about\s+(?:yourself|your\s+(?:background|experience|projects?|work))\b|\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bdescribe\s+(?:your\s+)?(?:relevant\s+experience|a\s+project|a\s+challenge|your\s+contribution|a\s+time\s+when)\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bwhat\s+are\s+your\s+(?:strengths?|weaknesses?|greatest\s+strength)\b|\bexplain\s+(?:your\s+)?(?:projects?|contributions?|experience|approach)\b|\bwhat\s+excites\s+you\s+about\b|\bwhat\s+interests\s+you\s+about\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.CONTACT,
    confidence: 0.94,
    test: ({ type, probe }) =>
      type === 'email' ||
      type === 'tel' ||
      /\be[\s-]*mail\b|\bphone\b|\bmobile\b|\btelephone\b|\bcontact\s*number\b|\blinkedin\b|\bgithub\b|\bportfolio\b|\bpersonal\s*website\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.LOCATION,
    confidence: 0.9,
    test: ({ probe }) =>
      /\baddress\b|\blocation\b|\bcity\b|\bstate\b|\bprovince\b|\bcountry\b|\bzip\b|\bpostal\s*code\b|\bpincode\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.PERSONAL,
    confidence: 0.9,
    test: ({ probe }) =>
      /\bfirst[\s_-]*name\b|\blast[\s_-]*name\b|\bfull[\s_-]*name\b|\bmiddle[\s_-]*name\b|\bsurname\b|\bgiven[\s_-]*name\b|\bfamily[\s_-]*name\b|\bpreferred[\s_-]*name\b|\bpronouns\b|\bdate\s*of\s*birth\b|\bdob\b|\bgender\b|\bnationality\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.EDUCATION,
    confidence: 0.88,
    test: ({ probe }) =>
      /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\bdegree\b|\bdiscipline\b|\bmajor\b|\bfield\s*of\s*study\b|\bgpa\b|\bcgpa\b|\bgraduation\b|\beducation\b|\bug\b|\bunder\s*grad(?:uate|uation)?\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.INTERNSHIP,
    confidence: 0.88,
    test: ({ probe }) => /\binternship\b|\bintern\b/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.EXPERIENCE,
    confidence: 0.86,
    test: ({ probe }) =>
      /\bcurrent\s*(?:company|designation)\b|\bpresent\s*designation\b|\bemployer\b|\bcompany\b|\bjob\s*title\b|\brole\b|\bwork\s*experience\b|\byears?\s*of\s*experience\b|\bexperience\s+in\s+years?\b|\brelevant\s+experience\b|\bemployment\b|\bresponsibilities\b|\bnotice\s*period\b|\bprevious\s*company\b/.test(
        probe
      ),
  },
  {
    category: FIELD_CATEGORIES.PROJECTS,
    confidence: 0.84,
    test: ({ probe }) => /\bproject\b|\bprojects\b/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.CERTIFICATIONS,
    confidence: 0.84,
    test: ({ probe }) => /\bcertificat(?:e|ion|ions)\b|\blicense\b/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.SKILLS,
    confidence: 0.82,
    test: ({ probe }) => /\bskills?\b|\btech\s*stack\b|\btechnologies\b|\bproficienc/.test(probe),
  },
  {
    category: FIELD_CATEGORIES.SUMMARY,
    confidence: 0.8,
    test: ({ probe }) =>
      /\bsummary\b|\babout\s*(?:yourself|you|me)\b|\bbio\b|\bobjective\b|\bheadline\b/.test(probe),
  },
];

const MINIMUM_CONFIDENCE = 0.6;

/**
 * Classifies a form field conservatively. Low-confidence matches return `unknown`
 * rather than guessing.
 */
export function classifyField({
  type,
  label,
  name,
  id,
  placeholder,
  sectionHeading = '',
  labelConfidence = 0.5,
}) {
  const probe = [label, name, id, placeholder, sectionHeading]
    .filter(Boolean)
    .join(' ')
    .replace(/[_-]+/g, ' ')
    .toLowerCase();

  for (const rule of RULES) {
    if (rule.test({ type, probe })) {
      const combined = Math.round(Math.min(0.99, rule.confidence * (0.65 + 0.35 * labelConfidence)) * 100) / 100;
      if (combined < MINIMUM_CONFIDENCE) {
        return { category: FIELD_CATEGORIES.UNKNOWN, confidence: combined };
      }
      return { category: rule.category, confidence: combined };
    }
  }

  return {
    category: FIELD_CATEGORIES.UNKNOWN,
    confidence: 0.25,
  };
}
