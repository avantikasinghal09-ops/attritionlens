export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number;
  Work_Life_Balance: number | null;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface GroupAttritionStat {
  label: string;
  headcount: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  avgTenureLeavers: number | null;
}

export interface ReasonStat {
  reason: string;
  count: number;
  shareOfExits: number;
}

export interface PayComparisonByLevel {
  jobLevel: string;
  leaverCount: number;
  stayerCount: number;
  avgLeaverCtc: number | null;
  avgStayerCtc: number | null;
  gapLakh: number | null;
}

export interface BinaryAssociationStat {
  label: string;
  groupA: { name: string; headcount: number; exits: number; rate: number };
  groupB: { name: string; headcount: number; exits: number; rate: number };
  diffPp: number;
}

export interface RatingBandStat {
  band: string;
  headcount: number;
  exits: number;
  rate: number;
}

export interface HighPerformerAnalysis {
  headcount: number;
  exits: number;
  attritionRate: number;
  shareOfAllExits: number;
  otherHeadcount: number;
  otherExits: number;
  otherAttritionRate: number;
  topReasons: ReasonStat[];
  overtimeCount: number;
  nonOvertimeCount: number;
  overtimeExitRate: number | null;
  nonOvertimeExitRate: number | null;
  avgYearsSincePromotionLeavers: number | null;
  avgYearsSincePromotionStayers: number | null;
}

export interface StoryContent {
  headline: string;
  context: string;
  insight: string;
  recommendedAction: string;
}

export interface HrActionItem {
  id: string;
  priority: number;
  title: string;
  owner: string;
  timeframe: string;
  dataBasis: string;
  intervention: string;
  successIndicator: string;
}

export interface AttritionAnalytics {
  headcount: number;
  exits: number;
  stayers: number;
  attritionRate: number;
  orgBaselineRate: number;
  rateDeltaVsOrgPp: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShareOfExits: number;
  avgTenureLeavers: number | null;
  avgTenureStayers: number | null;
  avgYearsSincePromoLeavers: number | null;
  avgYearsSincePromoStayers: number | null;
  byDepartment: GroupAttritionStat[];
  byJobLevel: GroupAttritionStat[];
  byLocation: GroupAttritionStat[];
  byTenureBand: GroupAttritionStat[];
  byExitReason: ReasonStat[];
  byExitType: ReasonStat[];
  overtimeAssociation: BinaryAssociationStat;
  promoGapAssociation: BinaryAssociationStat;
  jobSatisfactionBands: RatingBandStat[];
  managerRatingBands: RatingBandStat[];
  payByLevel: PayComparisonByLevel[];
  overallAvgCtcLeavers: number | null;
  overallAvgCtcStayers: number | null;
  highPerformers: HighPerformerAnalysis;
  story: StoryContent;
  actions: HrActionItem[];
}
