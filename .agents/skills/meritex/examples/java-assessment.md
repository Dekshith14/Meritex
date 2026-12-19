# Example: Java Developer Assessment Workflow

**User Prompt:**
> "Create a Java developer assessment with 30 questions, a 60-minute duration, and easy, medium and hard difficulty levels."

## Step 1: Plan & Validate Configuration (Dry-Run)
```bash
node scripts/create-assessment.js --dry-run --json '{
  "title": "Java Developer Assessment - Core & Spring",
  "description": "30-question MCQ evaluation covering Core Java, Concurrency, and Spring Boot.",
  "durationMinutes": 60,
  "questionsConfig": { "java_core": 15, "spring_boot": 15 },
  "thresholds": { "overall": 65, "java_core": 60, "spring_boot": 60 }
}'
```

## Step 2: Create Assessment in Meritex
```bash
node scripts/create-assessment.js --json '{
  "title": "Java Developer Assessment - Core & Spring",
  "description": "30-question MCQ evaluation covering Core Java, Concurrency, and Spring Boot.",
  "durationMinutes": 60,
  "questionsConfig": { "java_core": 15, "spring_boot": 15 },
  "thresholds": { "overall": 65, "java_core": 60, "spring_boot": 60 }
}'
```

## Step 3: Import Easy / Medium / Hard MCQs & Link to Assessment
```bash
node scripts/generate-questions.js --save --assessment-id "<ASSESSMENT_ID>" --json '[
  {
    "domainName": "Java Core",
    "difficulty": "easy",
    "questionText": "Which keyword prevents a Java class from being subclassed?",
    "options": ["static", "final", "abstract", "sealed"],
    "correctAnswer": 1
  },
  {
    "domainName": "Java Core",
    "difficulty": "medium",
    "questionText": "Which collection provides O(1) average lookup and is not thread-safe?",
    "options": ["Hashtable", "ConcurrentHashMap", "HashMap", "TreeMap"],
    "correctAnswer": 2
  },
  {
    "domainName": "Spring Boot",
    "difficulty": "hard",
    "questionText": "Which annotation marks a bean to be created only when a specific property is present?",
    "options": ["@ConditionalOnProperty", "@Value", "@ConfigurationProperties", "@Profile"],
    "correctAnswer": 0
  }
]'
```
