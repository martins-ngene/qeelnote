/**
 * Northwind Travel Demo World Content Skeleton (M1 Seed Dataset)
 *
 * Fictional 60-person travel company ("Northwind Travel") across 4 Confluence spaces
 * (MKT, SALES, OPS, FIN) and Jira project NWT.
 *
 * Contains 12 realistic business decisions embedded in multi-paragraph Confluence pages
 * and Jira work-item comments, including 2 planted cross-team contradictions:
 *   1. Free Tier Contradiction (Main Demo Flow, docs/PLAN.md §7):
 *      - SALES ("NGO & Humanitarian Travel Program"): "Sales agreed to keep a free tier for registered NGOs with up to 15 travelers."
 *      - MKT ("Q1 Self-Serve Pricing Sync"): "We will drop the free tier from Feb 1 across all self-serve plans."
 *   2. Q1 Discount Contradiction (Problem Statement, docs/PLAN.md §1):
 *      - MKT ("Q1 Campaign & Promotions Guardrails"): "Decision: We will offer no discounts in Q1 so our new baseline pricing holds."
 *      - SALES ("Q1 Enterprise Closing Playbook"): "We approved a 20% discount for annual deals signed before March 31."
 */

export interface SeedConfluencePage {
  spaceKey: 'MKT' | 'SALES' | 'OPS' | 'FIN';
  title: string;
  storageXhtml: string;
  embeddedDecisions: string[];
  contradictsPageTitle?: string;
}

export interface SeedJiraIssue {
  projectKey: 'NWT';
  summary: string;
  description: string;
  comments: string[];
  embeddedDecisions: string[];
}

export const NORTHWIND_CONFLUENCE_PAGES: readonly SeedConfluencePage[] = [
  {
    spaceKey: 'SALES',
    title: 'NGO & Humanitarian Travel Program Policy',
    storageXhtml: `
      <p>Attendees: Tunde Bakare (Sales Lead), Clara Chen (Partnerships), Mia Mensah (Account Exec).</p>
      <p>We reviewed adoption numbers from relief agencies and nonprofit field teams booking regional flights through Northwind Travel.</p>
      <p>Sales agreed to keep a free tier for registered NGOs with up to 15 travelers so humanitarian partners can onboard without procurement friction.</p>
      <p>Action item: Mia will update the nonprofit eligibility checklist by Friday.</p>
    `,
    embeddedDecisions: [
      'Sales agreed to keep a free tier for registered NGOs with up to 15 travelers.'
    ],
    contradictsPageTitle: 'Q1 Self-Serve Pricing Sync Notes'
  },
  {
    spaceKey: 'MKT',
    title: 'Q1 Self-Serve Pricing Sync Notes',
    storageXhtml: `
      <p>Attendees: Ada Okafor (Marketing Lead), Ben Mensah (Growth), Lina Gomez (Product Marketing).</p>
      <p>We analyzed Q4 cohort conversion and customer support ticket volume. Free accounts generated 64% of live-chat billing tickets while converting at less than 1.8%.</p>
      <p>We will drop the free tier from Feb 1 across all self-serve plans and replace it with a 14-day full-featured trial.</p>
      <p>Alternatives considered: capping the free tier at 2 travelers or disabling live chat for free workspaces.</p>
    `,
    embeddedDecisions: [
      'We will drop the free tier from Feb 1 across all self-serve plans and replace it with a 14-day full-featured trial.'
    ],
    contradictsPageTitle: 'NGO & Humanitarian Travel Program Policy'
  },
  {
    spaceKey: 'MKT',
    title: 'Q1 Campaign & Promotions Guardrails',
    storageXhtml: `
      <p>Context: Northwind Travel is launching simplified per-traveler pricing on February 1.</p>
      <p>Decision: We will offer no discounts in Q1 so our new baseline pricing holds cleanly across public campaigns and outbound collateral.</p>
      <p>Next review scheduled after March close once Q1 win-rate metrics settle.</p>
    `,
    embeddedDecisions: [
      'We will offer no discounts in Q1 so our new baseline pricing holds cleanly across public campaigns.'
    ],
    contradictsPageTitle: 'Q1 Enterprise Closing Playbook'
  },
  {
    spaceKey: 'SALES',
    title: 'Q1 Enterprise Closing Playbook',
    storageXhtml: `
      <p>Pipeline sync for mid-market companies migrating off legacy corporate travel agencies.</p>
      <p>To accelerate multi-seat commitments before quarter-end, we approved a 20% discount for annual deals signed before March 31 with 25 or more seats.</p>
      <p>Reps must attach the annual order form in Jira before issuing quotes.</p>
    `,
    embeddedDecisions: [
      'We approved a 20% discount for annual deals signed before March 31 with 25 or more seats.'
    ],
    contradictsPageTitle: 'Q1 Campaign & Promotions Guardrails'
  },
  {
    spaceKey: 'FIN',
    title: 'West Africa Card Acquiring & Payment Gateway Evaluation',
    storageXhtml: `
      <p>Evaluated Stripe, Paystack, and Adyen across NGN, GHS, KES, and USD corporate card settlement reliability and FX fees.</p>
      <p>We chose Paystack over Stripe for West African corporate card checkouts because local issuer authorization rates were 14 percentage points higher and settlement completed T+1.</p>
      <p>We also decided to standardize cross-border hotel supplier payouts in USD twice per month on the 1st and 15th.</p>
    `,
    embeddedDecisions: [
      'We chose Paystack over Stripe for West African corporate card checkouts.',
      'We decided to standardize cross-border hotel supplier payouts in USD twice per month.'
    ]
  },
  {
    spaceKey: 'OPS',
    title: 'Flight Disruption & 24-Hour Refund SLA Charter',
    storageXhtml: `
      <p>Weekly operations retrospective covering airline schedule changes during peak December travel.</p>
      <p>We decided to guarantee wallet refunds within 24 hours whenever a carrier cancels a domestic flight by fronting the credit prior to airline settlement.</p>
      <p>For after-hours emergency rebooking, we agreed on a 15-minute live response SLA for stranded travelers.</p>
    `,
    embeddedDecisions: [
      'We decided to guarantee wallet refunds within 24 hours whenever a carrier cancels a domestic flight.',
      'We agreed on a 15-minute live response SLA for stranded travelers.'
    ]
  },
  {
    spaceKey: 'OPS',
    title: 'Employee Remote Work & Travel Stipend Policy 2026',
    storageXhtml: `
      <p>People & Operations policy refresh for all 60 Northwind Travel team members.</p>
      <p>We approved a hybrid remote schedule requiring two anchor days per week only for hub-city teams while keeping distributed roles fully remote.</p>
      <p>Policy update: We will cap annual employee familiarization travel stipends at $2,500 per person, pre-approved by department leads.</p>
    `,
    embeddedDecisions: [
      'We approved a hybrid remote schedule requiring two anchor days per week only for hub-city teams.',
      'We will cap annual employee familiarization travel stipends at $2,500 per person.'
    ]
  },
  {
    spaceKey: 'FIN',
    title: 'Vendor Contract Approval Thresholds & Audit Retention',
    storageXhtml: `
      <p>Updated internal financial controls ahead of our annual external financial review.</p>
      <p>Finance decided that any software or GDS vendor contract above $15,000 ARR requires dual sign-off from Finance and Legal.</p>
    `,
    embeddedDecisions: [
      'Finance decided that any software or GDS vendor contract above $15,000 ARR requires dual sign-off from Finance and Legal.'
    ]
  }
];

export const NORTHWIND_JIRA_ISSUES: readonly SeedJiraIssue[] = [
  {
    projectKey: 'NWT',
    summary: 'Update self-serve checkout flow for Feb 1 pricing relaunch',
    description:
      'Implement checkout tier changes, 14-day trial banner, and payment gateway routing for Q1 relaunch.',
    comments: [
      'Synced with Marketing and Engineering this morning: we are going with a 30-day grandfathering window for existing free-tier workspaces created before Jan 15 so active trips are not interrupted.'
    ],
    embeddedDecisions: [
      'We are going with a 30-day grandfathering window for existing free-tier workspaces created before Jan 15.'
    ]
  }
];
