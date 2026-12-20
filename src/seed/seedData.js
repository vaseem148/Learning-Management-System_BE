import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Certificate from '../models/Certificate.js';
import Discussion from '../models/Discussion.js';
import Notification from '../models/Notification.js';
import Review from '../models/Review.js';
import { issueCertificateFor } from '../controllers/certificateController.js';

const img = (id) => `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

const INSTRUCTORS = [
  {
    name: 'Arjun Menon',
    email: 'arjun@lms.dev',
    headline: 'Senior Frontend Engineer · ex-Flipkart',
    bio: 'I have shipped React at scale for eight years and now teach the patterns I wish someone had shown me on day one.',
    skills: ['React', 'TypeScript', 'Next.js', 'Design Systems'],
    avatar: img('photo-1507003211169-0a1dd7228f2d'),
  },
  {
    name: 'Priya Ramesh',
    email: 'priya@lms.dev',
    headline: 'Data Scientist · PhD in Applied Statistics',
    bio: 'I turn messy spreadsheets into models that actually ship. Ten years across fintech and healthcare analytics.',
    skills: ['Python', 'Pandas', 'scikit-learn', 'Deep Learning'],
    avatar: img('photo-1494790108377-be9c29b29330'),
  },
  {
    name: 'Karthik Subramanian',
    email: 'karthik@lms.dev',
    headline: 'Cloud Architect · AWS Certified Solutions Architect',
    bio: 'I have migrated forty production workloads to the cloud. I teach infrastructure the way it actually behaves under load.',
    skills: ['AWS', 'Kubernetes', 'Terraform', 'DevOps'],
    avatar: img('photo-1500648767791-00dcc994a43e'),
  },
  {
    name: 'Meera Nair',
    email: 'meera@lms.dev',
    headline: 'Product Designer · Design Systems Lead',
    bio: 'Design is a craft you practise, not a talent you are born with. I teach the systems that make good design repeatable.',
    skills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping'],
    avatar: img('photo-1438761681033-6461ffad8d80'),
  },
];

const STUDENTS = [
  { name: 'Ravi Kumar', email: 'ravi@lms.dev', avatar: img('photo-1519085360753-af0119f7cbe7') },
  { name: 'Ananya Sharma', email: 'ananya@lms.dev', avatar: img('photo-1517841905240-472988babdf9') },
  { name: 'Vikram Patel', email: 'vikram@lms.dev', avatar: img('photo-1500648767791-00dcc994a43e') },
  { name: 'Divya Krishnan', email: 'divya@lms.dev', avatar: img('photo-1534528741775-53994a69daeb') },
  { name: 'Sanjay Iyer', email: 'sanjay@lms.dev', avatar: img('photo-1506794778202-cad84cf45f1d') },
  { name: 'Nithya Balan', email: 'nithya@lms.dev', avatar: img('photo-1544005313-94ddf0286df2') },
  { name: 'Rahul Verma', email: 'rahul@lms.dev', avatar: img('photo-1633332755192-727a05c4013d') },
  { name: 'Kavya Reddy', email: 'kavya@lms.dev', avatar: img('photo-1580489944761-15a19d654956') },
  { name: 'Aditya Rao', email: 'aditya@lms.dev', avatar: img('photo-1472099645785-5658abf4ff4e') },
  { name: 'Shreya Pillai', email: 'shreya@lms.dev', avatar: img('photo-1531123897727-8f129e1688ce') },
];

const COURSES = [
  {
    title: 'Modern React from Zero to Production',
    subtitle: 'Hooks, state machines, performance and the deployment story nobody teaches',
    category: 'Web Development',
    level: 'Intermediate',
    price: 1499,
    discountPrice: 999,
    thumbnail: img('photo-1633356122544-f134324a6cee'),
    instructor: 0,
    featured: true,
    tags: ['react', 'javascript', 'frontend', 'hooks'],
    outcomes: [
      'Build production React apps with confident state management',
      'Diagnose and fix render performance problems with the profiler',
      'Structure a codebase that survives a growing team',
      'Ship to Vercel with preview deploys and CI checks',
    ],
    requirements: ['Comfortable with JavaScript ES6', 'Basic HTML and CSS', 'Node.js installed'],
    sections: [
      {
        title: 'Foundations That Actually Matter',
        lessons: [
          ['Why React Re-renders (and When It Should Not)', 'video', 14],
          ['JSX Under the Hood', 'video', 11],
          ['Component Composition over Configuration', 'video', 16],
          ['Reading the React DevTools Profiler', 'video', 13],
        ],
      },
      {
        title: 'State Without the Spaghetti',
        lessons: [
          ['useState vs useReducer: Picking Correctly', 'video', 18],
          ['Context Is Not a State Manager', 'article', 9],
          ['Server State with TanStack Query', 'video', 22],
          ['Building a Typed Zustand Store', 'video', 19],
        ],
      },
      {
        title: 'Performance and Production',
        lessons: [
          ['Memoization: The 20% That Matters', 'video', 17],
          ['Code Splitting and Suspense Boundaries', 'video', 15],
          ['Error Boundaries and Graceful Failure', 'video', 12],
          ['Deploying with Preview Environments', 'video', 20],
        ],
      },
    ],
  },
  {
    title: 'Node.js and Express REST API Mastery',
    subtitle: 'Auth, validation, testing and the production hardening checklist',
    category: 'Web Development',
    level: 'Intermediate',
    price: 1299,
    thumbnail: img('photo-1555949963-aa79dcee981c'),
    instructor: 0,
    featured: true,
    tags: ['nodejs', 'express', 'api', 'backend'],
    outcomes: [
      'Design REST APIs that stay readable at fifty endpoints',
      'Implement JWT auth with refresh tokens and role guards',
      'Write integration tests that catch real regressions',
      'Harden an API against the OWASP top ten',
    ],
    requirements: ['JavaScript fundamentals', 'Basic command line comfort'],
    sections: [
      {
        title: 'API Design Principles',
        lessons: [
          ['Resources, Verbs and Status Codes', 'video', 15],
          ['Layered Architecture: Routes, Controllers, Services', 'video', 18],
          ['Error Handling That Does Not Leak', 'video', 14],
        ],
      },
      {
        title: 'Authentication and Authorization',
        lessons: [
          ['Hashing Passwords Correctly', 'video', 13],
          ['JWT Access and Refresh Token Flow', 'video', 24],
          ['Role-Based Access Control Middleware', 'video', 16],
          ['Rate Limiting and Brute Force Defence', 'article', 10],
        ],
      },
      {
        title: 'Data and Testing',
        lessons: [
          ['Mongoose Schema Design Patterns', 'video', 21],
          ['Aggregation Pipelines for Analytics', 'video', 19],
          ['Integration Testing with Supertest', 'video', 17],
        ],
      },
    ],
  },
  {
    title: 'Python for Data Science and Analytics',
    subtitle: 'Pandas, visualisation and the statistics you need to not fool yourself',
    category: 'Data Science',
    level: 'Beginner',
    price: 999,
    discountPrice: 699,
    thumbnail: img('photo-1526379095098-d400fd0bf935'),
    instructor: 1,
    featured: true,
    tags: ['python', 'pandas', 'data', 'analytics'],
    outcomes: [
      'Clean and reshape real messy datasets with pandas',
      'Build visualisations that communicate rather than decorate',
      'Apply hypothesis testing without common statistical traps',
      'Present findings a stakeholder will actually act on',
    ],
    requirements: ['No prior Python experience needed', 'A computer with internet'],
    sections: [
      {
        title: 'Python Fast Track',
        lessons: [
          ['Setting Up Jupyter and Your First Notebook', 'video', 12],
          ['Data Structures You Will Actually Use', 'video', 16],
          ['Writing Functions and Comprehensions', 'video', 14],
        ],
      },
      {
        title: 'Pandas in Anger',
        lessons: [
          ['DataFrames, Series and Indexing', 'video', 20],
          ['Cleaning Missing and Malformed Data', 'video', 23],
          ['GroupBy, Merge and Pivot', 'video', 25],
          ['Time Series Resampling', 'article', 11],
        ],
      },
      {
        title: 'Statistics and Storytelling',
        lessons: [
          ['Distributions and Descriptive Statistics', 'video', 18],
          ['Hypothesis Testing Without the Traps', 'video', 22],
          ['Matplotlib and Seaborn That Look Good', 'video', 19],
          ['Building a Findings Deck', 'article', 13],
        ],
      },
    ],
  },
  {
    title: 'Machine Learning Foundations',
    subtitle: 'From linear regression to neural networks, built by hand then with libraries',
    category: 'AI & Machine Learning',
    level: 'Advanced',
    price: 2499,
    discountPrice: 1799,
    thumbnail: img('photo-1677442136019-21780ecad995'),
    instructor: 1,
    featured: true,
    tags: ['machine learning', 'ai', 'python', 'neural networks'],
    outcomes: [
      'Derive and implement core algorithms from first principles',
      'Diagnose overfitting with proper validation strategy',
      'Tune models without leaking your test set',
      'Deploy a trained model behind a prediction API',
    ],
    requirements: ['Python and pandas', 'Linear algebra basics', 'Comfort with maths notation'],
    sections: [
      {
        title: 'Supervised Learning Core',
        lessons: [
          ['Linear Regression from Scratch', 'video', 26],
          ['Gradient Descent Intuition', 'video', 21],
          ['Logistic Regression and Decision Boundaries', 'video', 23],
          ['Regularisation: Ridge and Lasso', 'video', 18],
        ],
      },
      {
        title: 'Trees, Ensembles and Validation',
        lessons: [
          ['Decision Trees and Impurity Measures', 'video', 20],
          ['Random Forests and Bagging', 'video', 19],
          ['Gradient Boosting with XGBoost', 'video', 24],
          ['Cross Validation Done Right', 'article', 12],
        ],
      },
      {
        title: 'Neural Networks',
        lessons: [
          ['Perceptrons and Activation Functions', 'video', 22],
          ['Backpropagation Step by Step', 'video', 28],
          ['Training a Network in PyTorch', 'video', 25],
          ['Serving a Model as an API', 'video', 17],
        ],
      },
    ],
  },
  {
    title: 'UI/UX Design Systems in Figma',
    subtitle: 'Tokens, components and handoff that developers do not hate',
    category: 'Design',
    level: 'Beginner',
    price: 899,
    thumbnail: img('photo-1611224923853-80b023f02d71'),
    instructor: 3,
    tags: ['figma', 'design system', 'ui', 'ux'],
    outcomes: [
      'Build a token-driven design system from scratch',
      'Create component variants that scale to a whole product',
      'Run a usability test that produces actionable findings',
      'Hand off designs engineers can implement without guessing',
    ],
    requirements: ['A free Figma account', 'No design background required'],
    sections: [
      {
        title: 'Design Foundations',
        lessons: [
          ['Typography Scales and Vertical Rhythm', 'video', 17],
          ['Colour Systems and Accessible Contrast', 'video', 19],
          ['Spacing, Grids and Layout Rules', 'video', 15],
        ],
      },
      {
        title: 'Building the System',
        lessons: [
          ['Design Tokens in Figma Variables', 'video', 21],
          ['Component Variants and Properties', 'video', 24],
          ['Auto Layout Mastery', 'video', 20],
          ['Documenting Components for Handoff', 'article', 12],
        ],
      },
      {
        title: 'Research and Validation',
        lessons: [
          ['Running a Five-User Usability Test', 'video', 18],
          ['Turning Findings into Design Changes', 'video', 16],
        ],
      },
    ],
  },
  {
    title: 'Flutter Mobile App Development',
    subtitle: 'One codebase, two app stores, zero compromises on feel',
    category: 'Mobile Development',
    level: 'Intermediate',
    price: 1199,
    thumbnail: img('photo-1512941937669-90a1b58e7e9c'),
    instructor: 0,
    tags: ['flutter', 'dart', 'mobile', 'ios', 'android'],
    outcomes: [
      'Build responsive Flutter UIs that feel native on both platforms',
      'Manage state with Riverpod in a real app',
      'Integrate REST APIs with proper loading and error states',
      'Publish to the Play Store and App Store',
    ],
    requirements: ['Any programming experience', 'Flutter SDK installed'],
    sections: [
      {
        title: 'Dart and Widgets',
        lessons: [
          ['Dart in Ninety Minutes', 'video', 25],
          ['Everything Is a Widget', 'video', 18],
          ['Layout: Row, Column, Stack, Flex', 'video', 22],
        ],
      },
      {
        title: 'Real App Architecture',
        lessons: [
          ['State Management with Riverpod', 'video', 26],
          ['Navigation and Route Guards', 'video', 19],
          ['Calling REST APIs with Dio', 'video', 21],
          ['Local Persistence with Hive', 'article', 13],
        ],
      },
      {
        title: 'Ship It',
        lessons: [
          ['Animations That Feel Native', 'video', 20],
          ['Building Release Artifacts', 'video', 17],
        ],
      },
    ],
  },
  {
    title: 'AWS Cloud Practitioner Bootcamp',
    subtitle: 'Core services, real architectures and the certification exam',
    category: 'Cloud & DevOps',
    level: 'Beginner',
    price: 1799,
    discountPrice: 1299,
    thumbnail: img('photo-1451187580459-43490279c0fa'),
    instructor: 2,
    featured: true,
    tags: ['aws', 'cloud', 'devops', 'certification'],
    outcomes: [
      'Explain the core AWS services and when to use each',
      'Design a fault-tolerant three-tier architecture',
      'Control cost with the right instance and storage choices',
      'Pass the Cloud Practitioner exam',
    ],
    requirements: ['No cloud experience needed', 'An AWS free tier account'],
    sections: [
      {
        title: 'Cloud Fundamentals',
        lessons: [
          ['What the Cloud Actually Changed', 'video', 14],
          ['Regions, Availability Zones and Edge', 'video', 16],
          ['The Shared Responsibility Model', 'video', 12],
        ],
      },
      {
        title: 'Core Services',
        lessons: [
          ['EC2, AMIs and Instance Families', 'video', 23],
          ['S3 Storage Classes and Lifecycle', 'video', 20],
          ['VPC, Subnets and Security Groups', 'video', 25],
          ['RDS and DynamoDB: Choosing', 'video', 19],
          ['IAM Policies and Least Privilege', 'video', 21],
        ],
      },
      {
        title: 'Architecture and Exam Prep',
        lessons: [
          ['Building a Three-Tier Architecture', 'video', 27],
          ['Cost Optimisation Strategies', 'article', 14],
          ['Exam Strategy and Practice Questions', 'video', 18],
        ],
      },
    ],
  },
  {
    title: 'Ethical Hacking and Web Security',
    subtitle: 'Break your own applications before someone else does',
    category: 'Cyber Security',
    level: 'Advanced',
    price: 2199,
    thumbnail: img('photo-1550751827-4bd374c3f58b'),
    instructor: 2,
    tags: ['security', 'hacking', 'owasp', 'pentesting'],
    outcomes: [
      'Find and exploit the OWASP top ten in a lab environment',
      'Write a professional penetration test report',
      'Harden an application against the attacks you learned',
      'Set up a legal, isolated practice lab',
    ],
    requirements: [
      'Solid web development background',
      'Linux command line comfort',
      'Only test systems you own or are authorised to test',
    ],
    sections: [
      {
        title: 'Setting Up a Legal Lab',
        lessons: [
          ['Ethics, Scope and Authorisation', 'video', 16],
          ['Building an Isolated Test Lab', 'video', 20],
          ['Reconnaissance Fundamentals', 'video', 22],
        ],
      },
      {
        title: 'The OWASP Top Ten',
        lessons: [
          ['SQL Injection End to End', 'video', 26],
          ['Cross-Site Scripting: Stored and Reflected', 'video', 24],
          ['Broken Authentication and Session Flaws', 'video', 23],
          ['SSRF and Insecure Deserialization', 'video', 21],
          ['Security Misconfiguration Hunting', 'article', 15],
        ],
      },
      {
        title: 'Defence and Reporting',
        lessons: [
          ['Writing a Findings Report', 'video', 19],
          ['Hardening Checklist for Web Apps', 'video', 22],
        ],
      },
    ],
  },
  {
    title: 'Digital Marketing Growth Playbook',
    subtitle: 'SEO, content and paid acquisition that compounds',
    category: 'Marketing',
    level: 'Beginner',
    price: 0,
    thumbnail: img('photo-1460925895917-afdab827c52f'),
    instructor: 3,
    tags: ['marketing', 'seo', 'growth', 'free'],
    outcomes: [
      'Run keyword research that finds winnable terms',
      'Build a content engine that ranks over time',
      'Launch and optimise a paid campaign on a small budget',
      'Measure what actually drives revenue',
    ],
    requirements: ['No experience needed'],
    sections: [
      {
        title: 'Organic Growth',
        lessons: [
          ['How Search Engines Rank Pages Today', 'video', 17],
          ['Keyword Research for Winnable Terms', 'video', 21],
          ['On-Page SEO Checklist', 'article', 12],
          ['Building Topical Authority', 'video', 19],
        ],
      },
      {
        title: 'Paid and Analytics',
        lessons: [
          ['Your First Google Ads Campaign', 'video', 23],
          ['Reading Analytics Without Vanity Metrics', 'video', 20],
          ['Attribution and the Revenue Question', 'article', 14],
        ],
      },
    ],
  },
  {
    title: 'Startup Finance and Business Modeling',
    subtitle: 'Unit economics, runway and the spreadsheet investors ask for',
    category: 'Business',
    level: 'Intermediate',
    price: 1099,
    thumbnail: img('photo-1554224155-6726b3ff858f'),
    instructor: 3,
    tags: ['business', 'finance', 'startup', 'modeling'],
    outcomes: [
      'Build a three-statement financial model from scratch',
      'Calculate CAC, LTV and payback honestly',
      'Plan runway and understand dilution',
      'Present numbers that hold up in a diligence call',
    ],
    requirements: ['Comfort with spreadsheets', 'No finance degree needed'],
    sections: [
      {
        title: 'Unit Economics',
        lessons: [
          ['Revenue Models and Pricing', 'video', 18],
          ['CAC, LTV and Payback Period', 'video', 22],
          ['Cohort Analysis for Retention', 'video', 20],
        ],
      },
      {
        title: 'The Model',
        lessons: [
          ['Building a Three-Statement Model', 'video', 27],
          ['Scenario Planning and Sensitivity', 'video', 21],
          ['Runway, Burn and Fundraising Timing', 'video', 19],
          ['Cap Tables and Dilution', 'article', 15],
        ],
      },
    ],
  },
];

const QUIZ_BANK = {
  'Modern React from Zero to Production': {
    title: 'React Fundamentals Check',
    questions: [
      {
        question: 'What triggers a React component to re-render?',
        options: [
          'Any change to a variable inside the component',
          'A state or prop change, or a parent re-rendering',
          'Only a direct DOM mutation',
          'Calling the component function manually',
        ],
        correctIndex: 1,
        explanation: 'React re-renders on state changes, prop changes, or when the parent re-renders.',
      },
      {
        question: 'When is useReducer a better fit than useState?',
        options: [
          'Whenever you have more than one state variable',
          'When state transitions are complex and interdependent',
          'Only inside class components',
          'Never — useState always works',
        ],
        correctIndex: 1,
        explanation: 'useReducer shines when the next state depends on the previous one in non-trivial ways.',
      },
      {
        question: 'What problem does React.memo solve?',
        options: [
          'It caches API responses',
          'It prevents a component re-rendering when its props are unchanged',
          'It memoises expensive calculations inside a component',
          'It stores state between page reloads',
        ],
        correctIndex: 1,
        explanation: 'React.memo does a shallow prop comparison and skips the re-render when props match.',
      },
      {
        question: 'Why is Context a poor general-purpose state manager?',
        options: [
          'It cannot hold objects',
          'Every consumer re-renders whenever the context value changes',
          'It only works at the root of the tree',
          'It is deprecated',
        ],
        correctIndex: 1,
        explanation: 'Context has no selector mechanism, so all consumers re-render on any value change.',
      },
      {
        question: 'What does a Suspense boundary do?',
        options: [
          'Catches JavaScript errors',
          'Shows a fallback while a lazy child is loading',
          'Prevents network requests',
          'Batches state updates',
        ],
        correctIndex: 1,
        explanation: 'Suspense renders its fallback until the suspended child is ready.',
      },
    ],
  },
  'Python for Data Science and Analytics': {
    title: 'Pandas and Statistics Quiz',
    questions: [
      {
        question: 'Which pandas method combines rows from two DataFrames on a shared key?',
        options: ['concat', 'merge', 'stack', 'apply'],
        correctIndex: 1,
        explanation: 'merge performs a database-style join on one or more key columns.',
      },
      {
        question: 'What does df.groupby("city")["sales"].mean() return?',
        options: [
          'The overall mean of sales',
          'The mean sales per city',
          'A sorted list of cities',
          'The count of rows per city',
        ],
        correctIndex: 1,
        explanation: 'groupby splits by city, then the aggregation runs per group.',
      },
      {
        question: 'A p-value of 0.03 at alpha 0.05 means:',
        options: [
          'The null hypothesis is proven false',
          'You reject the null hypothesis at this significance level',
          'There is a 3% chance the alternative is true',
          'The effect size is large',
        ],
        correctIndex: 1,
        explanation: 'p < alpha means you reject the null. It says nothing about effect size or truth probability.',
      },
      {
        question: 'Which is the safest default for filling missing numeric values?',
        options: [
          'Always fill with zero',
          'It depends on the data — median is often safer than mean with outliers',
          'Always drop the rows',
          'Fill with the maximum value',
        ],
        correctIndex: 1,
        explanation: 'Imputation strategy depends on why data is missing and the distribution shape.',
      },
    ],
  },
  'AWS Cloud Practitioner Bootcamp': {
    title: 'AWS Core Services Quiz',
    questions: [
      {
        question: 'Under the shared responsibility model, who secures the guest OS on an EC2 instance?',
        options: ['AWS', 'The customer', 'Both equally', 'The AWS Marketplace vendor'],
        correctIndex: 1,
        explanation: 'AWS secures the cloud itself; the customer secures what they run in it.',
      },
      {
        question: 'Which S3 storage class suits data accessed roughly once a quarter?',
        options: ['S3 Standard', 'S3 Standard-IA', 'S3 Glacier Deep Archive', 'S3 Express One Zone'],
        correctIndex: 1,
        explanation: 'Standard-IA is built for infrequent access with millisecond retrieval.',
      },
      {
        question: 'What does a security group operate on?',
        options: [
          'Subnets, statelessly',
          'Instances, statefully',
          'The whole VPC, statelessly',
          'Only outbound traffic',
        ],
        correctIndex: 1,
        explanation: 'Security groups are stateful and attach to instance network interfaces.',
      },
      {
        question: 'What is the guiding principle of IAM policy design?',
        options: [
          'Grant admin access and restrict later',
          'Least privilege — grant only what is needed',
          'Use the root account for daily work',
          'Share credentials across the team',
        ],
        correctIndex: 1,
        explanation: 'Least privilege limits blast radius when credentials leak.',
      },
    ],
  },
  'Node.js and Express REST API Mastery': {
    title: 'REST API Design Quiz',
    questions: [
      {
        question: 'Which status code fits a successful POST that created a resource?',
        options: ['200 OK', '201 Created', '204 No Content', '302 Found'],
        correctIndex: 1,
        explanation: '201 signals creation and should include the new resource or its location.',
      },
      {
        question: 'Where should a JWT access token be validated?',
        options: [
          'In every controller separately',
          'In shared middleware before the route handler',
          'On the client only',
          'In the database layer',
        ],
        correctIndex: 1,
        explanation: 'Centralised middleware avoids a missed check on some new endpoint.',
      },
      {
        question: 'Why hash passwords with bcrypt rather than SHA-256?',
        options: [
          'SHA-256 is broken',
          'bcrypt is deliberately slow, resisting brute force',
          'bcrypt produces shorter output',
          'SHA-256 cannot handle long strings',
        ],
        correctIndex: 1,
        explanation: 'bcrypt has a tunable work factor, making offline cracking expensive.',
      },
    ],
  },
};

const DISCUSSION_SEEDS = [
  {
    title: 'Stuck on the profiler section — flame graph looks empty',
    body: 'I opened the React DevTools profiler and recorded an interaction, but the flame graph shows nothing at all. Am I missing a build setting? I am running the dev server, not a production build.',
  },
  {
    title: 'Is Zustand still worth learning if I know Redux Toolkit?',
    body: 'I already use RTK at work. Does this section teach anything transferable, or should I skip ahead to the performance module?',
  },
  {
    title: 'The merge vs concat distinction finally clicked',
    body: 'Just wanted to say the diagram in lesson 5 made this obvious after months of confusion. Posting in case it helps anyone else searching.',
  },
  {
    title: 'Getting a 403 on the S3 lifecycle lab',
    body: 'Following the lab exactly but the lifecycle rule creation returns AccessDenied. My IAM user has S3FullAccess. What else is needed?',
  },
  {
    title: 'Suggestion: add a section on testing custom hooks',
    body: 'The course covers component testing well but skips hooks. Would love a lesson on renderHook and common pitfalls.',
  },
];

const REVIEW_COMMENTS = [
  'The pacing is excellent — nothing is padded and nothing is rushed. Best course I have taken on this topic.',
  'Finally an instructor who explains why, not just how. The architecture section alone was worth the price.',
  'Practical and honest. It shows the messy parts other courses skip over.',
  'Great content overall. I would have liked one more project at the end, but the fundamentals are solid.',
  'The examples come from real production code and it shows. Highly recommended.',
  'Clear explanations and good exercises. Took me about three weeks part-time.',
  'Very thorough. Some sections assume more background than the description suggests, so brush up first.',
  'Genuinely changed how I approach this at work. The debugging lessons are gold.',
];

function lessonBody(title, courseTitle) {
  return `## ${title}

This lesson is part of **${courseTitle}**.

### What you will learn

We start from the problem this technique actually solves, then build up the solution step by step. Rather than memorising an API surface, you will finish this lesson understanding the trade-off it represents and when reaching for it is the wrong call.

### Key points

- The underlying mechanism, explained without hand-waving
- A worked example taken from a real production codebase
- The two mistakes almost everyone makes the first time
- How to verify your implementation actually works

### Practice

Work through the exercise in the resources panel before moving on. The next lesson assumes you have it running locally.`;
}

export async function seedDatabase({ silent = false } = {}) {
  const log = (...args) => {
    if (!silent) console.log(...args);
  };

  log('\n🌱 Seeding database…');

  await Promise.all([
    User.deleteMany({}),
    Course.deleteMany({}),
    Lesson.deleteMany({}),
    Enrollment.deleteMany({}),
    Quiz.deleteMany({}),
    QuizAttempt.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    Certificate.deleteMany({}),
    Discussion.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
  ]);

  // ---- Users ----
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@lms.dev',
    password: 'admin123',
    role: 'admin',
    headline: 'Platform Administrator',
    avatar: img('photo-1560250097-0b93528c311a'),
  });

  const instructors = await User.create(
    INSTRUCTORS.map((i) => ({ ...i, password: 'instructor123', role: 'instructor' }))
  );

  const students = await User.create(
    STUDENTS.map((s, idx) => ({
      ...s,
      password: 'student123',
      role: 'student',
      headline: ['Aspiring developer', 'Career switcher', 'CS undergraduate', 'Working professional'][
        idx % 4
      ],
      createdAt: daysAgo(randInt(5, 60)),
    }))
  );

  log(`   ✔ ${1 + instructors.length + students.length} users`);

  // ---- Courses, sections and lessons ----
  const courses = [];
  for (const def of COURSES) {
    const course = new Course({
      title: def.title,
      subtitle: def.subtitle,
      description: `${def.subtitle}\n\nThis course takes you from the fundamentals through to production-ready work. Every module builds on the last, with exercises drawn from real projects rather than toy examples. You will finish with something you can put in a portfolio and defend in an interview.`,
      category: def.category,
      level: def.level,
      price: def.price,
      discountPrice: def.discountPrice ?? null,
      thumbnail: def.thumbnail,
      instructor: instructors[def.instructor]._id,
      tags: def.tags,
      outcomes: def.outcomes,
      requirements: def.requirements,
      status: 'published',
      isFeatured: Boolean(def.featured),
      sections: def.sections.map((s, i) => ({ title: s.title, order: i })),
      createdAt: daysAgo(randInt(30, 120)),
    });
    await course.save();

    let order = 0;
    let totalDuration = 0;
    const lessonDocs = [];

    def.sections.forEach((sectionDef, sIdx) => {
      sectionDef.lessons.forEach(([title, type, duration], lIdx) => {
        totalDuration += duration;
        lessonDocs.push({
          course: course._id,
          section: course.sections[sIdx]._id,
          title,
          order: order++,
          type,
          duration,
          content: lessonBody(title, def.title),
          videoUrl: type === 'video' ? 'https://www.w3schools.com/html/mov_bbb.mp4' : '',
          isPreview: sIdx === 0 && lIdx === 0,
          resources: [
            { name: 'Lesson notes (PDF)', url: '#' },
            { name: 'Starter code', url: '#' },
          ],
        });
      });
    });

    const lessons = await Lesson.insertMany(lessonDocs);
    course.totalLessons = lessons.length;
    course.totalDuration = totalDuration;
    await course.save();

    courses.push({ doc: course, lessons });
  }

  log(`   ✔ ${courses.length} courses with ${courses.reduce((s, c) => s + c.lessons.length, 0)} lessons`);

  // ---- Quizzes ----
  const quizzes = [];
  for (const { doc: course } of courses) {
    const bank = QUIZ_BANK[course.title];
    if (!bank) continue;

    const quiz = await Quiz.create({
      course: course._id,
      title: bank.title,
      description: 'Check your understanding before moving to the next module.',
      questions: bank.questions.map((q) => ({ ...q, points: 1 })),
      passingScore: 60,
      timeLimit: 15,
      attemptsAllowed: 3,
    });
    quizzes.push(quiz);
  }

  log(`   ✔ ${quizzes.length} quizzes`);

  // ---- Assignments ----
  const assignments = [];
  for (const { doc: course, lessons } of courses.slice(0, 6)) {
    const assignment = await Assignment.create({
      course: course._id,
      lesson: lessons[Math.floor(lessons.length / 2)]?._id || null,
      title: `${course.title.split(' ').slice(0, 3).join(' ')} — Practical Project`,
      description: 'Apply what you learned across the course to a project of your own.',
      instructions: `Build a small project that demonstrates the core techniques from this course.

**Requirements**
1. Use at least three concepts covered in the modules
2. Include a short README explaining your design decisions
3. Push to a public repository and submit the link

**Grading**
- Correctness and completeness — 50 points
- Code quality and structure — 30 points
- README and reasoning — 20 points`,
      dueDate: new Date(Date.now() + randInt(5, 25) * 86400000),
      maxPoints: 100,
    });
    assignments.push(assignment);
  }

  log(`   ✔ ${assignments.length} assignments`);

  // ---- Enrollments, progress, reviews, attempts, submissions ----
  let enrollmentCount = 0;
  let reviewCount = 0;
  let certCount = 0;

  for (const student of students) {
    const chosen = pick(courses, randInt(2, 5));

    for (const { doc: course, lessons } of chosen) {
      // Weighted so the dashboards show a realistic mix of progress states.
      const roll = Math.random();
      const targetProgress = roll < 0.2 ? 100 : roll < 0.75 ? randInt(15, 85) : randInt(0, 10);
      const completeCount = Math.round((targetProgress / 100) * lessons.length);
      const completed = lessons.slice(0, completeCount).map((l) => l._id);
      const progress = lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0;

      const enrollment = await Enrollment.create({
        student: student._id,
        course: course._id,
        completedLessons: completed,
        progress,
        lastAccessedLesson: lessons[Math.max(0, completeCount - 1)]?._id,
        pricePaid: course.discountPrice ?? course.price,
        completedAt: progress === 100 ? daysAgo(randInt(1, 20)) : null,
        status: progress === 100 ? 'completed' : 'active',
        createdAt: daysAgo(randInt(1, 45)),
        updatedAt: daysAgo(randInt(0, 5)),
      });
      enrollmentCount += 1;

      await Course.findByIdAndUpdate(course._id, { $inc: { enrolledCount: 1 } });

      // Students who got somewhere leave a review.
      if (progress > 30 && Math.random() < 0.6) {
        await Review.create({
          course: course._id,
          student: student._id,
          rating: randInt(0, 10) < 7 ? 5 : randInt(3, 4),
          comment: REVIEW_COMMENTS[randInt(0, REVIEW_COMMENTS.length - 1)],
          createdAt: daysAgo(randInt(1, 30)),
        });
        reviewCount += 1;
      }

      // Quiz attempts for courses that have one.
      const quiz = quizzes.find((q) => q.course.equals(course._id));
      if (quiz && progress > 20) {
        const attempts = randInt(1, 2);
        for (let a = 0; a < attempts; a += 1) {
          const graded = quiz.questions.map((question) => {
            const correct = Math.random() < 0.55 + a * 0.2;
            const selectedIndex = correct
              ? question.correctIndex
              : (question.correctIndex + 1) % question.options.length;
            return { questionId: question._id, selectedIndex, isCorrect: correct };
          });
          const earned = graded.filter((g) => g.isCorrect).length;
          const total = quiz.questions.length;
          const score = Math.round((earned / total) * 100);

          await QuizAttempt.create({
            quiz: quiz._id,
            student: student._id,
            course: course._id,
            answers: graded,
            score,
            earnedPoints: earned,
            totalPoints: total,
            passed: score >= quiz.passingScore,
            timeTaken: randInt(180, 800),
            createdAt: daysAgo(randInt(1, 25)),
          });
        }
      }

      // Assignment submissions, some already graded.
      const assignment = assignments.find((a) => a.course.equals(course._id));
      if (assignment && progress > 40 && Math.random() < 0.7) {
        const isGraded = Math.random() < 0.6;
        await Submission.create({
          assignment: assignment._id,
          student: student._id,
          course: course._id,
          content: 'Here is my project repository: https://github.com/example/course-project\n\nI focused on keeping the module boundaries clean and wrote tests for the core logic. The README covers the trade-offs I made around state management.',
          status: isGraded ? 'graded' : 'submitted',
          grade: isGraded ? randInt(65, 98) : null,
          feedback: isGraded
            ? 'Solid work. Your structure is clean and the README explains your reasoning well. Watch the error handling in the data layer — a few paths fail silently.'
            : '',
          gradedBy: isGraded ? course.instructor : null,
          gradedAt: isGraded ? daysAgo(randInt(1, 10)) : null,
          createdAt: daysAgo(randInt(2, 20)),
        });
      }

      if (progress === 100) {
        await issueCertificateFor(student, course._id);
        certCount += 1;
      }
    }
  }

  log(`   ✔ ${enrollmentCount} enrollments, ${reviewCount} reviews, ${certCount} certificates`);

  // Sync the denormalised ratings once all reviews exist.
  await Promise.all(courses.map(({ doc }) => Review.syncCourseRating(doc._id)));

  // ---- Discussions ----
  let threadCount = 0;
  for (const { doc: course, lessons } of courses.slice(0, 6)) {
    const enrolled = await Enrollment.find({ course: course._id }).select('student').limit(6);
    if (!enrolled.length) continue;

    for (const seed of pick(DISCUSSION_SEEDS, randInt(1, 3))) {
      const author = enrolled[randInt(0, enrolled.length - 1)].student;
      const thread = await Discussion.create({
        course: course._id,
        lesson: lessons[randInt(0, lessons.length - 1)]._id,
        author,
        title: seed.title,
        body: seed.body,
        upvotes: pick(students, randInt(0, 4)).map((s) => s._id),
        createdAt: daysAgo(randInt(1, 20)),
      });
      threadCount += 1;

      // The instructor answers most questions.
      if (Math.random() < 0.75) {
        await Discussion.create({
          course: course._id,
          lesson: thread.lesson,
          author: course.instructor,
          body: 'Good question — this trips up a lot of people. The short answer is that the behaviour depends on which build you are running. Check the setup notes in the resources panel for the exact configuration, and let me know if it still does not work.',
          parent: thread._id,
          upvotes: pick(students, randInt(1, 5)).map((s) => s._id),
          createdAt: daysAgo(randInt(0, 15)),
        });
        thread.replyCount = 1;
        thread.isResolved = Math.random() < 0.5;
        await thread.save();
      }
    }
  }

  log(`   ✔ ${threadCount} discussion threads`);

  // ---- Notifications ----
  const notifications = [];
  for (const student of students.slice(0, 8)) {
    const enrolled = await Enrollment.find({ student: student._id })
      .populate('course', 'title slug')
      .limit(2);

    enrolled.forEach((e) => {
      if (!e.course) return;
      notifications.push({
        user: student._id,
        type: 'course',
        title: 'New lesson added',
        message: `A lesson was added to "${e.course.title}"`,
        link: `/learn/${e.course.slug}`,
        isRead: Math.random() < 0.4,
        createdAt: daysAgo(randInt(0, 10)),
      });
    });

    notifications.push({
      user: student._id,
      type: 'announcement',
      title: 'Welcome to the platform',
      message: 'Browse the catalog and pick up where you left off any time.',
      link: '/dashboard',
      isRead: true,
      createdAt: daysAgo(randInt(20, 50)),
    });
  }

  for (const instructor of instructors) {
    notifications.push({
      user: instructor._id,
      type: 'enrollment',
      title: 'Enrollment milestone',
      message: 'Your courses passed a new enrollment milestone this week.',
      link: '/instructor',
      isRead: false,
      createdAt: daysAgo(randInt(0, 6)),
    });
  }

  await Notification.insertMany(notifications);
  log(`   ✔ ${notifications.length} notifications`);

  log('\n✅ Seed complete\n');
  log('   Demo accounts (password in brackets)');
  log('   ─────────────────────────────────────');
  log('   Admin       admin@lms.dev      [admin123]');
  log('   Instructor  arjun@lms.dev      [instructor123]');
  log('   Student     ravi@lms.dev       [student123]\n');

  return {
    users: 1 + instructors.length + students.length,
    courses: courses.length,
    enrollments: enrollmentCount,
  };
}

export default seedDatabase;
