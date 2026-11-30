export type StageId = 'orders' | 'credit' | 'shipping' | 'billing';
export type DirectionMode = 'overview' | 'vouch' | 'trace' | 'match';
export type CameraPreset = 'isometric' | 'top' | 'front' | 'focus';
export type BuilderModuleType =
  | 'orders_terminal'
  | 'credit_gate'
  | 'shipping_dock'
  | 'billing_vault'
  | 'control_pylon'
  | 'conduit_bridge'
  | 'scanner_arch';

export interface PlacedModule {
  id: string;
  type: BuilderModuleType;
  stageId: StageId;
  gridX: number;
  gridZ: number;
  rotationY: number; // radians: 0, PI/2, PI, 3*PI/2
  label: string;
  controlId?: string;
  isCore?: boolean;
}

export interface CycleLaneInfo {
  id: number;
  name: string;
  accounts: string;
  description: string;
  active: boolean;
  flowSummary: string[];
}

export interface StageDetail {
  id: StageId;
  code: string;
  tag: string;
  title: string;
  summary: string;
  docs: { name: string; desc: string }[];
  controls: { id: string; text: string }[];
  tests: { type: string; text: string }[];
  callout: string;
  gridPos: { x: number; z: number };
}

export interface InternalControlItem {
  id: string;
  code: string;
  stageId: StageId;
  title: string;
  description: string;
  objectiveIds: string[];
  defaultEnabled: boolean;
  isDeficiencyFix?: boolean;
}

export interface AuditObjectiveRow {
  id: string;
  num: string;
  name: string;
  assertion: string;
  specific: string;
  direction: DirectionMode;
  directionLabel: string;
  stages: StageId[];
  controls: string[];
  deficiencies: string;
  toc: string[];
  stot: string[];
}

export interface AuditScenario {
  id: string;
  label: string;
  title: string;
  risk: string;
  stageId: StageId;
  stageName: string;
  objectiveId: string;
  objectiveName: string;
  control: string;
  relevantControlId: string;
  direction: DirectionMode;
  directionLabel: string;
  procedure: string;
  simPacketType: 'valid' | 'duplicate' | 'unbilled' | 'cutoff' | 'overlimit';
}

export interface BuilderCatalogItem {
  type: BuilderModuleType;
  name: string;
  shortName: string;
  stageId: StageId;
  description: string;
  accentHex: string;
}

export const CYCLE_LANES: CycleLaneInfo[] = [
  {
    id: 1,
    name: '1. Sales (Cash & Credit)',
    accounts: 'Sales · Accounts Receivable',
    description: 'Primary Lane: Customer Order → Credit Approval → Shipping (Bill of Lading) → Billing & Sales Journal → GL & AR Database.',
    active: true,
    flowSummary: ['Customer Order', 'Credit Check', 'Shipping Doc', 'Sales Invoice', 'Sales Journal & GL'],
  },
  {
    id: 2,
    name: '2. Cash Receipts',
    accounts: 'Cash in Bank · Accounts Receivable',
    description: 'Remittance advice processing, prelisting of cash receipts, bank deposit, and AR subsidiary reduction.',
    active: false,
    flowSummary: ['Remittance Advice', 'Prelisting of Cash', 'Deposit Slip', 'Cash Receipts Journal', 'GL & AR Database'],
  },
  {
    id: 3,
    name: '3. Sales Returns & Allowances',
    accounts: 'Sales Returns · Accounts Receivable',
    description: 'Receiving report for returned goods, authorized credit memo issuance, and adjustment of customer balance.',
    active: false,
    flowSummary: ['Receiving Report', 'Credit Memo', 'Returns Journal', 'AR Subsidiary Adjustment'],
  },
  {
    id: 4,
    name: '4. Write-off of Uncollectibles',
    accounts: 'Allowance for Doubtful Accounts · AR',
    description: 'Uncollectible account authorization form approved by treasurer/controller after collection exhaustion.',
    active: false,
    flowSummary: ['Collection History', 'Write-off Authorization', 'General Journal Entry', 'AR Master Removal'],
  },
  {
    id: 5,
    name: '5. Estimate of Bad Debt',
    accounts: 'Bad Debt Expense · Allowance',
    description: 'Periodic aging of accounts receivable and management estimate of expected credit losses.',
    active: false,
    flowSummary: ['AR Aging Schedule', 'Credit Loss Model', 'Adjusting Entry', 'Financial Statement Presentation'],
  },
];

export const STAGE_DETAILS: Record<StageId, StageDetail> = {
  orders: {
    id: 'orders',
    code: 'FUNC 01',
    tag: 'Initiates Cycle',
    title: 'Processing Customer Orders',
    summary:
      'A customer request for goods initiates the sales and collection cycle. Legally, it is an offer to buy goods under specified terms and triggers creation of a prenumbered Sales Order.',
    docs: [
      {
        name: 'Customer Order',
        desc: 'Request for merchandise received by phone, web portal, EDI, or sales rep.',
      },
      {
        name: 'Sales Order',
        desc: 'Internal prenumbered document communicating item description, quantity, and terms for credit approval and shipment authorization.',
      },
    ],
    controls: [
      { id: 'AUTH', text: 'System validates customer ID against approved customer database.' },
      { id: 'C2', text: 'Recorded sales are supported by approved customer orders and authorized shipping documents.' },
    ],
    tests: [
      { type: 'TOC · Proc. 13e', text: 'Examine customer order for evidence of proper approval and authorized terms.' },
      { type: 'STOT · Proc. 13d/e', text: 'Include customer order and sales order in the 3-way match against invoice and bill of lading.' },
    ],
    callout: 'Occurrence & Accuracy link: Without an authentic order, shipments risk being fictitious or misstated.',
    gridPos: { x: -6, z: 0 },
  },
  credit: {
    id: 'credit',
    code: 'FUNC 02',
    tag: 'Authorization Gate',
    title: 'Granting Credit',
    summary:
      'Before goods leave the warehouse, an authorized officer or automated control compares proposed order + existing AR balance against preapproved credit limits.',
    docs: [
      {
        name: 'Authorized Sales Order',
        desc: 'Carries electronic credit approval timestamp serving as authority to ship goods.',
      },
      {
        name: 'Credit Limit Master File',
        desc: 'Stores customer credit limits and real-time receivable exposure.',
      },
    ],
    controls: [
      { id: 'C1', text: 'Automated credit check compares order + balance against authorized credit limits.' },
      { id: 'SOD', text: 'Credit-granting function is separated from sales personnel to prevent uncollectible sales.' },
    ],
    tests: [
      { type: 'TOC · Proc. 13e', text: 'Examine sample of customer orders and sales orders for evidence of credit approval.' },
      { type: 'ITGC / ADA Test', text: 'Submit a test order exceeding a customer credit limit and observe automated system rejection.' },
    ],
    callout: 'Prevents excessive bad debts (Realizable Value) and unauthorized shipments (Occurrence).',
    gridPos: { x: -2, z: 0 },
  },
  shipping: {
    id: 'shipping',
    code: 'FUNC 03',
    tag: 'Revenue Trigger',
    title: 'Shipping Goods',
    summary:
      'Critical point where ownership/control transfers and performance obligation is satisfied. Prepares prenumbered Bill of Lading and updates perpetual inventory via barcode scanners.',
    docs: [
      {
        name: 'Shipping Document (Bill of Lading)',
        desc: 'Prepared at shipment; prenumbered and essential for timely billing and cutoff accuracy.',
      },
    ],
    controls: [
      { id: 'C4', text: 'Shipping documents forwarded to billing daily and billed the next day.' },
      { id: 'C5', text: 'Prenumbered bills of lading accounted for weekly to detect unbilled shipments.' },
    ],
    tests: [
      { type: 'TOC · Proc. 10', text: 'Account for a numerical sequence of shipping documents to spot gaps or duplicates.' },
      { type: 'STOT · Proc. 11 (Tracing)', text: 'Trace selected shipping documents forward to duplicate sales invoices and Sales Journal (Completeness).' },
      { type: 'STOT · Proc. 13c (Cutoff)', text: 'Compare shipping dates on bills of lading against invoice and journal recording dates.' },
    ],
    callout: 'Starting point for Tracing (Completeness): Every shipped Bill of Lading must appear in the Sales Journal.',
    gridPos: { x: 2, z: 0 },
  },
  billing: {
    id: 'billing',
    code: 'FUNC 04',
    tag: 'Recording & Posting',
    title: 'Billing Customers & Recording Sales',
    summary:
      'Generates the Duplicate Sales Invoice from approved price lists, records transactions in the Sales Journal, and posts automatically to the AR Database and General Ledger.',
    docs: [
      { name: 'Duplicate Sales Invoice', desc: 'Bills customer for exact quantity shipped at authorized price list rates.' },
      { name: 'Sales Journal & Transaction File', desc: 'Chronological ledger of billed sales transactions.' },
      { name: 'AR Database & General Ledger', desc: 'Customer subsidiary balances reconciled monthly with GL control account.' },
    ],
    controls: [
      { id: 'C3 / C6', text: 'Segregation of billing/recording/cash; batch totals of qty shipped matched with qty billed.' },
      { id: 'C7 / C8', text: 'Unit prices pulled from approved price list database; sales transactions internally verified.' },
      { id: 'C9–C11', text: 'Auto-posting to AR/GL; monthly AR-GL reconciliation; monthly statements mailed to customers.' },
      { id: 'DEF-DUP', text: 'Hillsburg Deficiency: No internal check preventing duplicate entry of the same invoice number.' },
    ],
    tests: [
      { type: 'STOT · Proc. 14 (Vouching)', text: 'Vouch recorded sales from Sales Journal backward to invoice, bill of lading, and customer order (Occurrence).' },
      { type: 'STOT · Proc. 13b (3-Way Match)', text: 'Recompute prices/extensions and match Order ↔ Bill of Lading ↔ Sales Invoice.' },
      { type: 'STOT · Proc. 1 & 13a', text: 'Foot/cross-foot Sales Journal and trace totals to General Ledger and AR Database.' },
    ],
    callout: 'Starting point for Vouching (Occurrence): Auditing backward from Sales Journal catches fictitious or duplicate sales.',
    gridPos: { x: 6, z: 0 },
  },
};

export const INTERNAL_CONTROLS: InternalControlItem[] = [
  {
    id: 'C1',
    code: 'C1',
    stageId: 'credit',
    title: 'Automated Credit Limit Check',
    description: 'System compares proposed order + AR balance to preapproved limit before shipping.',
    objectiveIds: ['occurrence'],
    defaultEnabled: true,
  },
  {
    id: 'C2',
    code: 'C2',
    stageId: 'orders',
    title: 'Approved Orders & Shipping Support',
    description: 'Sales only recorded when backed by approved customer order and authorized shipping doc.',
    objectiveIds: ['occurrence', 'accuracy'],
    defaultEnabled: true,
  },
  {
    id: 'C3',
    code: 'C3',
    stageId: 'billing',
    title: 'Segregation of Duties (SOD)',
    description: 'Separates credit, billing, recording, and cash custody responsibilities.',
    objectiveIds: ['occurrence'],
    defaultEnabled: true,
  },
  {
    id: 'C4',
    code: 'C4',
    stageId: 'shipping',
    title: 'Daily Shipping-to-Billing Handoff',
    description: 'Bills of lading sent to billing daily and invoiced the next business day.',
    objectiveIds: ['completeness', 'timing'],
    defaultEnabled: true,
  },
  {
    id: 'C5',
    code: 'C5',
    stageId: 'shipping',
    title: 'Prenumbered Shipping Sequence Check',
    description: 'Bills of lading prenumbered and accounted for weekly to spot unbilled shipments.',
    objectiveIds: ['completeness'],
    defaultEnabled: true,
  },
  {
    id: 'C6',
    code: 'C6',
    stageId: 'billing',
    title: 'Batch Totals (Shipped vs. Billed)',
    description: 'Data control clerk reconciles batch quantities shipped against quantities billed.',
    objectiveIds: ['completeness', 'accuracy'],
    defaultEnabled: true,
  },
  {
    id: 'C7',
    code: 'C7',
    stageId: 'billing',
    title: 'Approved Master Price List',
    description: 'Unit selling prices locked to authorized pricing database (no manual overrides).',
    objectiveIds: ['accuracy'],
    defaultEnabled: true,
  },
  {
    id: 'C8',
    code: 'C8',
    stageId: 'billing',
    title: 'Internal Verification of Invoices',
    description: 'Independent check of invoice extensions and GL account classification.',
    objectiveIds: ['accuracy', 'classification'],
    defaultEnabled: true,
  },
  {
    id: 'C9',
    code: 'C9',
    stageId: 'billing',
    title: 'Monthly Customer Statements',
    description: 'Statements mailed monthly to customers to surface billing or posting disputes.',
    objectiveIds: ['occurrence', 'accuracy', 'posting'],
    defaultEnabled: true,
  },
  {
    id: 'C10',
    code: 'C10',
    stageId: 'billing',
    title: 'Automated AR & GL Posting',
    description: 'Transactions post automatically from Sales Transaction File to AR Database & GL.',
    objectiveIds: ['posting', 'timing'],
    defaultEnabled: true,
  },
  {
    id: 'C11',
    code: 'C11',
    stageId: 'billing',
    title: 'Monthly AR-to-GL Reconciliation',
    description: 'Independent monthly tie-out between AR subsidiary database and GL control account.',
    objectiveIds: ['posting'],
    defaultEnabled: true,
  },
  {
    id: 'DEF-DUP',
    code: 'DEF',
    stageId: 'billing',
    title: 'Duplicate Invoice Entry Check (Hillsburg Deficiency)',
    description: 'OFF by default in Hillsburg case: enables automated duplicate-invoice lock in Sales Journal.',
    objectiveIds: ['occurrence'],
    defaultEnabled: false,
    isDeficiencyFix: true,
  },
];

export const OBJECTIVES_DATA: AuditObjectiveRow[] = [
  {
    id: 'occurrence',
    num: '01',
    name: 'Occurrence',
    assertion: 'Occurrence',
    specific: 'Recorded sales are for shipments actually made to nonfictitious customers.',
    direction: 'vouch',
    directionLabel: 'Vouching (Journal → Docs)',
    stages: ['orders', 'credit', 'shipping', 'billing'],
    controls: [
      'C1: Credit approved automatically vs. authorized limits.',
      'C2: Sales supported by authorized shipping docs & approved customer orders.',
      'C3: Separation of duties among billing, recording, and cash handling.',
      'C9: Monthly statements sent to customers.',
    ],
    deficiencies: 'Hillsburg Deficiency: Lack of internal verification preventing duplicate invoice recording.',
    toc: [
      'Examine customer order for credit approval (Proc. 13e).',
      'Examine sales invoice for supporting bill of lading and customer order (Proc. 13b).',
      'Observe whether monthly statements are sent (Proc. 6).',
    ],
    stot: [
      'Review sales journal & database for unusual transactions/amounts (Proc. 1).',
      'Account for a sequence of sales invoices (Proc. 12).',
      'Vouch recorded sales from sales journal to invoice, bill of lading, sales order & customer order (Proc. 14).',
    ],
  },
  {
    id: 'completeness',
    num: '02',
    name: 'Completeness',
    assertion: 'Completeness',
    specific: 'Existing sales transactions are recorded; all GAAP-required disclosures are included.',
    direction: 'trace',
    directionLabel: 'Tracing (Shipping Doc → Journal)',
    stages: ['shipping', 'billing'],
    controls: [
      'C4: Shipping documents forwarded to billing daily and billed next day.',
      'C5: Shipping documents prenumbered and accounted for weekly.',
      'C6: Batch totals of quantities shipped compared with quantities billed.',
    ],
    deficiencies: 'Unbilled shipment risk arises whenever shipping-to-billing batch matching fails.',
    toc: [
      'Account for a numerical sequence of shipping documents (Proc. 10).',
      'Examine batch totals file for initials of data control clerk (Proc. 8).',
    ],
    stot: [
      'Trace selected shipping documents to the sales journal to ensure every shipment is billed (Proc. 11).',
      'Perform substantive analytical procedures on revenue trends.',
    ],
  },
  {
    id: 'accuracy',
    num: '03',
    name: 'Accuracy',
    assertion: 'Accuracy',
    specific: 'Recorded sales reflect exact shipped quantities, authorized prices, and correct extensions.',
    direction: 'match',
    directionLabel: '3-Way Match & Recomputation',
    stages: ['orders', 'shipping', 'billing'],
    controls: [
      'C2: Supported by authorized shipping docs and approved customer orders.',
      'C6: Batch totals shipped vs. billed.',
      'C7: Unit prices pulled from approved price list database.',
      'C8: Sales transactions internally verified.',
      'C9: Monthly statements sent to customers.',
    ],
    deficiencies: 'Manual price overrides or unverified extensions can create billing misstatements.',
    toc: [
      'Examine sales invoice for supporting documents and internal verification (Proc. 13b).',
      'Examine batch totals file for clerk initials (Proc. 8).',
      'Examine approved price list for accuracy and authorization (Proc. 9).',
    ],
    stot: [
      'Trace entries in sales journal to duplicate sales invoices (Proc. 13b).',
      'Recompute prices and extensions on sales invoices (Proc. 13b).',
      'Three-way match: Vouch details on sales invoices to shipping doc (13c), sales order (13d), and customer order (13e).',
    ],
  },
  {
    id: 'posting',
    num: '04',
    name: 'Posting & Summarization',
    assertion: 'Accuracy',
    specific: 'Sales transactions are properly included in the AR database and summarized into the GL.',
    direction: 'overview',
    directionLabel: 'Footing & Master-File Tracing',
    stages: ['billing'],
    controls: [
      'C10: Computer automatically posts transactions to AR database and GL.',
      'C11: AR database reconciled to general ledger monthly.',
      'C9: Monthly statements sent to customers.',
    ],
    deficiencies: 'Wrong-customer posting mitigated by C9 monthly statements and C11 AR-GL tie-out.',
    toc: [
      'Examine evidence that AR database is reconciled to GL monthly (Proc. 7).',
      'Observe whether monthly statements are sent (Proc. 6).',
    ],
    stot: [
      'Trace selected invoices from sales journal to AR database for amount, date & invoice # (Proc. 13a).',
      'Foot and cross-foot sales journal via audit software and trace totals to GL (Proc. 1).',
    ],
  },
  {
    id: 'classification',
    num: '05',
    name: 'Classification',
    assertion: 'Classification',
    specific: 'Sales are classified in the proper GL accounts (cash vs. credit, excluding fixed asset disposals).',
    direction: 'overview',
    directionLabel: 'Nondirectional Inspection',
    stages: ['billing'],
    controls: [
      'C8: Sales transactions internally verified for proper account classification.',
      'Automated chart-of-accounts coding in billing module.',
    ],
    deficiencies: 'Misclassification risk rises on non-inventory asset sales or segmented revenue lines.',
    toc: ['Examine sales documentation for internal verification of account classification (Proc. 13b).'],
    stot: ['Examine supporting documents to determine proper classification and compare with GL account charged (Proc. 13b).'],
  },
  {
    id: 'timing',
    num: '06',
    name: 'Timing (Cutoff)',
    assertion: 'Cutoff',
    specific: 'Sales transactions are recorded on the correct accounting date upon shipment.',
    direction: 'overview',
    directionLabel: 'Date Comparison (Ship vs. Journal)',
    stages: ['shipping', 'billing'],
    controls: [
      'C4: Shipping documents forwarded daily and billed the next day.',
      'C10: Automated real-time recording upon shipment entry.',
    ],
    deficiencies: 'Year-end shipping delays or premature billing before dispatch create cutoff errors.',
    toc: ['Observe daily forwarding of shipping docs to billing and verify prompt billing timing.'],
    stot: ['Compare dates on bills of lading with dates on duplicate invoices, sales journal, and AR database (Proc. 13c, 13b, 13a).'],
  },
  {
    id: 'presentation',
    num: '07',
    name: 'Presentation',
    assertion: 'Presentation',
    specific: 'Revenue is properly aggregated and disclosures in financial statements are understandable.',
    direction: 'overview',
    directionLabel: 'Disclosure Review',
    stages: ['billing'],
    controls: [
      'Independent CFO/controller review of financial statement aggregation and revenue footnotes.',
    ],
    deficiencies: 'Complex contracts (related parties, consignment, right of return) risk omitted disclosures.',
    toc: ['Inspect evidence of management review of financial statement aggregation and footnotes.'],
    stot: ['Examine contract terms for large/unusual sales and review revenue recognition footnote disclosures (Proc. 24).'],
  },
];

export const AUDIT_SCENARIOS: AuditScenario[] = [
  {
    id: 'sc-valid',
    label: 'Baseline',
    title: 'Standard Credit Sale (Hillsburg Hardware Co.)',
    risk: 'Nominal — Controls Operating Effectively',
    stageId: 'orders',
    stageName: 'Full Cycle (Orders → GL)',
    objectiveId: 'accuracy',
    objectiveName: 'All 7 Objectives',
    control: 'C1–C11 Active across all 4 Business Functions',
    relevantControlId: 'C1',
    direction: 'overview',
    directionLabel: 'End-to-End System Flow',
    procedure: 'Customer order #4821 passes C1 credit limit, ships via BOL #9012, bills at C7 price list, and posts to AR & GL.',
    simPacketType: 'valid',
  },
  {
    id: 'sc-duplicate',
    label: 'Scenario 01',
    title: 'Sales invoice recorded twice in Sales Journal',
    risk: 'Overstatement of Sales & AR',
    stageId: 'billing',
    stageName: 'Billing & Recording Sales',
    objectiveId: 'occurrence',
    objectiveName: 'Occurrence',
    control: 'Hillsburg Deficiency (No duplicate invoice check unless DEF-DUP enabled)',
    relevantControlId: 'DEF-DUP',
    direction: 'vouch',
    directionLabel: 'Vouching (Journal → Source Docs)',
    procedure: 'Account for numerical sequence of sales invoices (Proc. 12); vouch recorded entries backward to unique bills of lading (Proc. 14).',
    simPacketType: 'duplicate',
  },
  {
    id: 'sc-unbilled',
    label: 'Scenario 02',
    title: 'Goods shipped to customer but never billed',
    risk: 'Understatement of Sales & AR',
    stageId: 'shipping',
    stageName: 'Shipping Goods → Billing',
    objectiveId: 'completeness',
    objectiveName: 'Completeness',
    control: 'C5 (Prenumbered shipping docs accounted weekly) & C6 (Batch totals)',
    relevantControlId: 'C5',
    direction: 'trace',
    directionLabel: 'Tracing (Shipping Doc → Journal)',
    procedure: 'Account for numerical sequence of bills of lading (Proc. 10) and trace forward to duplicate sales invoices and Sales Journal (Proc. 11).',
    simPacketType: 'unbilled',
  },
  {
    id: 'sc-cutoff',
    label: 'Scenario 03',
    title: 'Dec 31 shipment recorded in Jan 2027 period',
    risk: 'Period Cutoff Misstatement',
    stageId: 'shipping',
    stageName: 'Shipping Goods & Billing',
    objectiveId: 'timing',
    objectiveName: 'Timing (Cutoff)',
    control: 'C4 (Daily forwarding & next-day billing) & C10 (Real-time posting)',
    relevantControlId: 'C4',
    direction: 'match',
    directionLabel: 'Date Comparison & 3-Way Match',
    procedure: 'Compare dates on bills of lading near year-end against duplicate invoices, sales journal, and AR database (Proc. 13c, 13b, 13a).',
    simPacketType: 'cutoff',
  },
  {
    id: 'sc-credit',
    label: 'Scenario 04',
    title: 'Salesperson pushes order for over-limit buyer',
    risk: 'Excessive Bad Debts / Uncollectible AR',
    stageId: 'credit',
    stageName: 'Granting Credit',
    objectiveId: 'occurrence',
    objectiveName: 'Occurrence & Realizable Value',
    control: 'C1 (Automated credit limit gate) & Segregation from Sales',
    relevantControlId: 'C1',
    direction: 'overview',
    directionLabel: 'Control Inspection & Automated Test',
    procedure: 'Examine customer order for credit approval (Proc. 13e); test automated gate by submitting an over-limit order.',
    simPacketType: 'overlimit',
  },
];

export const BUILDER_CATALOG: BuilderCatalogItem[] = [
  {
    type: 'orders_terminal',
    name: 'Order Intake Terminal',
    shortName: 'Order Hub',
    stageId: 'orders',
    description: 'FUNC 01: Captures Customer Orders & prints prenumbered Sales Orders.',
    accentHex: '#3b82f6',
  },
  {
    type: 'credit_gate',
    name: 'Credit Authorization Gate',
    shortName: 'Credit Gate',
    stageId: 'credit',
    description: 'FUNC 02: Automated C1 credit limit barrier & SOD partition.',
    accentHex: '#f59e0b',
  },
  {
    type: 'shipping_dock',
    name: 'Shipping & BOL Dock',
    shortName: 'Ship Dock',
    stageId: 'shipping',
    description: 'FUNC 03: Hardware crate dispatch bay & prenumbered Bill of Lading scanner.',
    accentHex: '#10b981',
  },
  {
    type: 'billing_vault',
    name: 'Billing, Journal & GL Vault',
    shortName: 'Billing & GL',
    stageId: 'billing',
    description: 'FUNC 04: 3-Way Match prism, Sales Journal drum & AR/GL monoliths.',
    accentHex: '#6366f1',
  },
  {
    type: 'control_pylon',
    name: 'Control Checkpoint Pylon',
    shortName: 'Control C-Node',
    stageId: 'billing',
    description: 'Places an internal control beacon (C1–C11) on any grid tile.',
    accentHex: '#06b6d4',
  },
  {
    type: 'scanner_arch',
    name: 'ADA Process Mining Arch',
    shortName: 'ADA Scanner',
    stageId: 'shipping',
    description: 'Optical telemetry gantry logging timestamps & sequence gaps.',
    accentHex: '#a855f7',
  },
  {
    type: 'conduit_bridge',
    name: 'Conduit Track Segment',
    shortName: 'Conduit',
    stageId: 'orders',
    description: 'Elevated glass-and-steel document transfer rail.',
    accentHex: '#64748b',
  },
];

export const DEFAULT_HILLSBURG_BLUEPRINT: PlacedModule[] = [
  {
    id: 'core-orders',
    type: 'orders_terminal',
    stageId: 'orders',
    gridX: -6,
    gridZ: 0,
    rotationY: 0,
    label: 'FUNC 01 · Customer & Sales Orders',
    controlId: 'C2',
    isCore: true,
  },
  {
    id: 'core-conduit-1',
    type: 'conduit_bridge',
    stageId: 'orders',
    gridX: -4,
    gridZ: 0,
    rotationY: 0,
    label: 'Order → Credit Rail',
    isCore: true,
  },
  {
    id: 'core-credit',
    type: 'credit_gate',
    stageId: 'credit',
    gridX: -2,
    gridZ: 0,
    rotationY: 0,
    label: 'FUNC 02 · Granting Credit (C1)',
    controlId: 'C1',
    isCore: true,
  },
  {
    id: 'core-conduit-2',
    type: 'conduit_bridge',
    stageId: 'credit',
    gridX: 0,
    gridZ: 0,
    rotationY: 0,
    label: 'Approved Order → Shipping Rail',
    isCore: true,
  },
  {
    id: 'core-shipping',
    type: 'shipping_dock',
    stageId: 'shipping',
    gridX: 2,
    gridZ: 0,
    rotationY: 0,
    label: 'FUNC 03 · Shipping Goods (BOL)',
    controlId: 'C5',
    isCore: true,
  },
  {
    id: 'core-conduit-3',
    type: 'conduit_bridge',
    stageId: 'shipping',
    gridX: 4,
    gridZ: 0,
    rotationY: 0,
    label: 'BOL → Billing Daily Handoff (C4)',
    controlId: 'C4',
    isCore: true,
  },
  {
    id: 'core-billing',
    type: 'billing_vault',
    stageId: 'billing',
    gridX: 6,
    gridZ: 0,
    rotationY: 0,
    label: 'FUNC 04 · Billing, Journal & GL',
    controlId: 'C10',
    isCore: true,
  },
  {
    id: 'core-ada-1',
    type: 'scanner_arch',
    stageId: 'shipping',
    gridX: 2,
    gridZ: -2,
    rotationY: 0,
    label: 'ADA Sequence Monitor (Proc. 10)',
    controlId: 'C5',
  },
  {
    id: 'core-ctrl-c8',
    type: 'control_pylon',
    stageId: 'billing',
    gridX: 6,
    gridZ: -2,
    rotationY: 0,
    label: 'Control C8/C11 Verification Pylon',
    controlId: 'C8',
  },
];
