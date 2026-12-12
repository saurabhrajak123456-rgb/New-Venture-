export interface SampleDatasetSpec {
  id: string;
  title: string;
  subtitle: string;
  fileName: string;
  domain: string;
  isLocalLiftSalonCaseStudy: boolean;
  disclaimer: string;
  headers: string[];
  rows: Record<string, unknown>[];
  approxSizeBytes: number;
}

// Deterministic pseudo-random generator for reproducible sample datasets
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addDays(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function generateSalonDataset(): SampleDatasetSpec {
  const rng = createRng(202604);
  const headers = [
    'Customer ID',
    'Enquiry Date',
    'Enquiry Source',
    'Service Requested',
    'Customer Response Time',
    'Booking Status',
    'Appointment Date',
    'Customer Visit History',
    'Revenue',
    'Follow-up Status',
  ];

  const sources = ['Instagram Ads', 'Google Maps', 'Referral', 'Walk-in', 'Website Form', 'WhatsApp'];
  const services = [
    { name: 'Precision Haircut', basePrice: 68 },
    { name: 'Balayage & Color', basePrice: 185 },
    { name: 'Keratin Treatment', basePrice: 230 },
    { name: 'Facial & Spa', basePrice: 120 },
    { name: 'Manicure & Pedicure', basePrice: 75 },
    { name: 'Bridal Package', basePrice: 540 },
  ];

  const rows: Record<string, unknown>[] = [];
  const total = 236;

  for (let i = 0; i < total; i++) {
    const custNum = 1001 + (i < 170 ? i : Math.floor(rng() * 165)); // repeat customers
    const custId = `SAL-${custNum}`;
    const dayOffset = Math.floor(rng() * 175);
    const enquiryDate = addDays('2026-01-05', dayOffset);

    const srcRoll = rng();
    const source =
      srcRoll < 0.28
        ? 'Instagram Ads'
        : srcRoll < 0.52
          ? 'Google Maps'
          : srcRoll < 0.68
            ? 'Referral'
            : srcRoll < 0.82
              ? 'WhatsApp'
              : srcRoll < 0.93
                ? 'Website Form'
                : 'Walk-in';

    const svcRoll = rng();
    const svc =
      svcRoll < 0.28
        ? services[0]
        : svcRoll < 0.52
          ? services[1]
          : svcRoll < 0.68
            ? services[2]
            : svcRoll < 0.83
              ? services[3]
              : svcRoll < 0.94
                ? services[4]
                : services[5];

    const visitHistory = custNum < 1055 ? Math.floor(rng() * 11) + 2 : Math.floor(rng() * 4);

    // Response time in minutes (walk-in fast, web form slower)
    let responseMinutes =
      source === 'Walk-in'
        ? Math.round(2 + rng() * 8)
        : source === 'WhatsApp' || source === 'Google Maps'
          ? Math.round(6 + rng() * 35)
          : Math.round(15 + rng() * 130);

    // Inject 4 realistic response-time outliers
    if (i === 19 || i === 88 || i === 142 || i === 204) {
      responseMinutes = Math.round(320 + rng() * 240);
    }

    // Conversion likelihood depends on response time, visit history, and source
    let conversionScore = 0.62;
    if (responseMinutes <= 20) conversionScore += 0.2;
    else if (responseMinutes > 90) conversionScore -= 0.28;
    if (visitHistory >= 3) conversionScore += 0.14;
    if (source === 'Referral' || source === 'Walk-in') conversionScore += 0.12;

    let followUpStatus = 'Completed';
    const fRoll = rng();
    if (conversionScore > 0.65) {
      followUpStatus = fRoll < 0.68 ? 'Completed' : fRoll < 0.9 ? 'Automated SMS Sent' : 'Pending';
    } else {
      followUpStatus = fRoll < 0.35 ? 'Not Contacted' : fRoll < 0.65 ? 'Pending' : 'Automated SMS Sent';
    }

    if (followUpStatus === 'Not Contacted') conversionScore -= 0.18;

    const statusRoll = rng();
    let bookingStatus = 'Booked';
    if (statusRoll < Math.max(0.15, Math.min(0.9, conversionScore))) {
      bookingStatus = 'Booked';
    } else if (statusRoll < 0.84) {
      bookingStatus = 'Lost Enquiry';
    } else if (statusRoll < 0.93) {
      bookingStatus = 'Cancelled';
    } else {
      bookingStatus = 'No-Show';
    }

    // Slight realistic casing inconsistency on 4 rows for Quality Engine demonstration
    let sourceCell = source;
    if (i === 41 || i === 117) {
      sourceCell = source.toLowerCase();
    }

    const apptDate =
      bookingStatus === 'Booked' || bookingStatus === 'Cancelled' || bookingStatus === 'No-Show'
        ? i === 65
          ? null // missing appointment date anomaly
          : addDays(enquiryDate, Math.floor(1 + rng() * 14))
        : null;

    let revenue: number | null = null;
    if (bookingStatus === 'Booked') {
      const variance = 0.88 + rng() * 0.32;
      revenue = Math.round(svc.basePrice * variance + visitHistory * 4);
      if (svc.name === 'Bridal Package' && rng() > 0.5) {
        revenue = Math.round(revenue * 1.45);
      }
    } else if (bookingStatus === 'Cancelled' || bookingStatus === 'No-Show') {
      revenue = 0;
    } else {
      revenue = null;
    }

    const row: Record<string, unknown> = {
      'Customer ID': custId,
      'Enquiry Date': enquiryDate,
      'Enquiry Source': sourceCell,
      'Service Requested': svc.name,
      'Customer Response Time': i === 130 ? null : responseMinutes,
      'Booking Status': bookingStatus,
      'Appointment Date': apptDate,
      'Customer Visit History': visitHistory,
      Revenue: revenue,
      'Follow-up Status': followUpStatus,
    };

    rows.push(row);

    // Inject 4 exact duplicate rows to demonstrate duplicate detection
    if (i === 14 || i === 57 || i === 103 || i === 181) {
      rows.push({ ...row });
    }
  }

  return {
    id: 'locallift-salon',
    title: 'LocalLift AI — Salon Appointment & Enquiry Case Study',
    subtitle: 'Flagship LocalLift AI SMB salon funnel, response time, booking conversion, and revenue dataset',
    fileName: 'locallift_salon_enquiries_sample.csv',
    domain: 'Local Beauty & Wellness Business',
    isLocalLiftSalonCaseStudy: true,
    disclaimer:
      'Sample Demonstration Data Only — Synthetic salon enquiry and booking records created to illustrate LocalLift AI analytics workflows. Not real customer information.',
    headers,
    rows,
    approxSizeBytes: JSON.stringify(rows).length,
  };
}

function generateRetailSalesDataset(): SampleDatasetSpec {
  const rng = createRng(88421);
  const headers = [
    'Transaction ID',
    'Order Date',
    'Store Region',
    'Product Category',
    'Customer Tier',
    'Units Sold',
    'Unit Price',
    'Discount Rate',
    'Marketing Spend',
    'Total Revenue',
  ];

  const regions = ['Northeast', 'Midwest', 'West Coast', 'Southeast'];
  const categories = [
    { name: 'Home Appliances', price: 210 },
    { name: 'Consumer Electronics', price: 340 },
    { name: 'Apparel & Footwear', price: 78 },
    { name: 'Organic Grocery', price: 34 },
    { name: 'Personal Care', price: 46 },
  ];
  const tiers = ['Standard', 'Silver', 'Gold', 'Platinum'];

  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < 200; i++) {
    const cat = categories[Math.floor(rng() * categories.length)];
    const region = regions[Math.floor(rng() * regions.length)];
    const tier = tiers[Math.min(3, Math.floor(rng() * 3.4))];
    const units = Math.max(1, Math.round(1 + rng() * 6 + (tier === 'Platinum' ? 2 : 0)));
    const discount = rng() < 0.4 ? Math.round((0.05 + rng() * 0.2) * 100) / 100 : 0;
    const unitPrice = Math.round(cat.price * (0.9 + rng() * 0.25) * 100) / 100;
    const mktSpend = Math.round((12 + units * 8 + rng() * 40) * 100) / 100;
    let totalRev = Math.round(units * unitPrice * (1 - discount) * 100) / 100;
    if (i === 25 || i === 148) totalRev = Math.round(totalRev * 3.8 * 100) / 100; // bulk outlier

    const row: Record<string, unknown> = {
      'Transaction ID': `TXN-${5000 + i}`,
      'Order Date': addDays('2026-01-01', Math.floor(rng() * 180)),
      'Store Region': region,
      'Product Category': cat.name,
      'Customer Tier': tier,
      'Units Sold': units,
      'Unit Price': unitPrice,
      'Discount Rate': i % 37 === 0 ? null : discount,
      'Marketing Spend': mktSpend,
      'Total Revenue': totalRev,
    };
    rows.push(row);
    if (i === 50 || i === 120) rows.push({ ...row });
  }

  return {
    id: 'retail-sales',
    title: 'Retail Store Sales & Promotion Performance',
    subtitle: 'Multi-region store transactions, discount rates, marketing attribution, and order revenue',
    fileName: 'retail_sales_sample.csv',
    domain: 'Retail & Store Operations',
    isLocalLiftSalonCaseStudy: false,
    disclaimer: 'Sample Demonstration Data — Synthetic retail sales dataset for testing analytics and algorithm recommendations.',
    headers,
    rows,
    approxSizeBytes: JSON.stringify(rows).length,
  };
}

function generateCustomerChurnDataset(): SampleDatasetSpec {
  const rng = createRng(55109);
  const headers = [
    'Customer ID',
    'Signup Date',
    'Plan Tier',
    'Contract Type',
    'Tenure Months',
    'Monthly Charge',
    'Support Tickets',
    'Weekly Active Hours',
    'Auto Renew',
    'Churned',
  ];

  const plans = ['Starter', 'Growth', 'Pro', 'Enterprise'];
  const contracts = ['Monthly', 'Annual', 'Two-Year'];
  const rows: Record<string, unknown>[] = [];

  for (let i = 0; i < 215; i++) {
    const plan = plans[Math.floor(rng() * plans.length)];
    const contract = rng() < 0.58 ? 'Monthly' : rng() < 0.85 ? 'Annual' : 'Two-Year';
    const tenure = Math.max(1, Math.round(1 + rng() * 44));
    const monthlyFee =
      plan === 'Starter' ? 29 : plan === 'Growth' ? 79 : plan === 'Pro' ? 149 : 349;
    const tickets = Math.floor(rng() * (contract === 'Monthly' ? 7 : 3));
    const activeHours = Math.round((2 + rng() * 18) * 10) / 10;
    const autoRenew = rng() < 0.72 ? 'Yes' : 'No';

    let churnProb = 0.14;
    if (contract === 'Monthly') churnProb += 0.16;
    if (tickets >= 4) churnProb += 0.28;
    if (tenure <= 4) churnProb += 0.14;
    if (activeHours < 4.5) churnProb += 0.15;
    if (autoRenew === 'No') churnProb += 0.12;

    const churned = rng() < Math.min(0.85, churnProb) ? 'Yes' : 'No';

    rows.push({
      'Customer ID': `USR-${8000 + i}`,
      'Signup Date': addDays('2024-06-01', Math.floor(rng() * 550)),
      'Plan Tier': plan,
      'Contract Type': contract,
      'Tenure Months': tenure,
      'Monthly Charge': monthlyFee,
      'Support Tickets': i % 29 === 0 ? null : tickets,
      'Weekly Active Hours': i % 23 === 0 ? null : activeHours,
      'Auto Renew': autoRenew,
      Churned: churned,
    });
  }

  return {
    id: 'customer-churn',
    title: 'Customer Subscription & Churn Risk',
    subtitle: 'SaaS subscription tenure, engagement hours, support ticket load, and imbalanced churn outcomes',
    fileName: 'customer_subscription_churn_sample.csv',
    domain: 'SaaS & Subscription Retention',
    isLocalLiftSalonCaseStudy: false,
    disclaimer: 'Sample Demonstration Data — Synthetic customer account dataset for retention and churn modeling.',
    headers,
    rows,
    approxSizeBytes: JSON.stringify(rows).length,
  };
}

function generateEcommerceDataset(): SampleDatasetSpec {
  const rng = createRng(99312);
  const headers = [
    'Order ID',
    'Order Date',
    'Traffic Channel',
    'Device Type',
    'Items In Cart',
    'Discount Applied',
    'Shipping Tier',
    'Delivery Days',
    'Order Value',
    'Returned',
    'Customer Rating',
  ];

  const channels = ['Organic Search', 'Paid Social', 'Email Campaign', 'Direct', 'Affiliate'];
  const devices = ['Mobile', 'Desktop', 'Tablet'];
  const shipTiers = ['Standard', 'Express', 'Next-Day'];
  const rows: Record<string, unknown>[] = [];

  for (let i = 0; i < 210; i++) {
    const channel = channels[Math.floor(rng() * channels.length)];
    const device = rng() < 0.58 ? 'Mobile' : rng() < 0.92 ? 'Desktop' : 'Tablet';
    const items = Math.max(1, Math.round(1 + rng() * 5));
    const discountApplied = rng() < 0.42 ? 'True' : 'False';
    const shipTier = rng() < 0.6 ? 'Standard' : rng() < 0.88 ? 'Express' : 'Next-Day';
    const deliveryDays =
      shipTier === 'Next-Day' ? 1 + (rng() < 0.15 ? 2 : 0) : shipTier === 'Express' ? Math.round(2 + rng() * 2) : Math.round(4 + rng() * 5);
    const orderValue = Math.round((28 + items * 34 + rng() * 65) * (discountApplied === 'True' ? 0.88 : 1) * 100) / 100;
    const returned = deliveryDays >= 7 || (items >= 4 && rng() < 0.35) ? 'Yes' : rng() < 0.08 ? 'Yes' : 'No';
    const rating =
      returned === 'Yes'
        ? Math.max(1, Math.min(5, Math.round(2 + rng() * 2)))
        : Math.max(3, Math.min(5, Math.round(3.8 + rng() * 1.2)));

    rows.push({
      'Order ID': `ORD-${30000 + i}`,
      'Order Date': addDays('2026-02-01', Math.floor(rng() * 150)),
      'Traffic Channel': channel,
      'Device Type': device,
      'Items In Cart': items,
      'Discount Applied': discountApplied,
      'Shipping Tier': shipTier,
      'Delivery Days': deliveryDays,
      'Order Value': orderValue,
      Returned: returned,
      'Customer Rating': i % 18 === 0 ? null : rating,
    });
  }

  return {
    id: 'ecommerce-orders',
    title: 'E-Commerce Orders & Return Funnel',
    subtitle: 'Digital channel attribution, cart size, shipping speed, returns, and customer ratings',
    fileName: 'ecommerce_orders_sample.csv',
    domain: 'E-Commerce & Fulfillment',
    isLocalLiftSalonCaseStudy: false,
    disclaimer: 'Sample Demonstration Data — Synthetic e-commerce order dataset for funnel and return analytics.',
    headers,
    rows,
    approxSizeBytes: JSON.stringify(rows).length,
  };
}

export const SAMPLE_DATASETS: SampleDatasetSpec[] = [
  generateSalonDataset(),
  generateRetailSalesDataset(),
  generateCustomerChurnDataset(),
  generateEcommerceDataset(),
];
