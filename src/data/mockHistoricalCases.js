export const mockHistoricalCases = [
    {
        caseId: 'HIST-MUM-101',
        microMarket: 'MM-MUM-ANDHERI-E',
        localityName: 'Andheri East',
        location: 'Andheri East, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '2 BHK',
        sizeMin: 750,
        sizeMax: 1050,
        sizeSqft: 890,
        sizeBand: '700-900 sqft',
        ageBucket: 'Mid-age',
        legalProfile: 'Clear',
        closedDate: '2025-02-14',
        caseAgeYears: 1.8,
        contribution: {
            confidenceDelta: 0.04,
            liquidityDelta: 0.02,
            distressDelta: -0.01
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 72,
            valuationDeviationPct: 2.1,
            recoveryRatio: 0.96,
            recoveryQuality: 'High'
        }
    },
    {
        caseId: 'HIST-MUM-102',
        microMarket: 'MM-MUM-ANDHERI-W',
        localityName: 'Andheri West',
        location: 'Andheri West, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '3 BHK',
        sizeMin: 1100,
        sizeMax: 1450,
        sizeSqft: 1240,
        sizeBand: '1100-1300 sqft',
        ageBucket: 'New',
        legalProfile: 'Clear',
        closedDate: '2024-11-08',
        caseAgeYears: 2.1,
        contribution: {
            confidenceDelta: 0.05,
            liquidityDelta: 0.03,
            distressDelta: -0.02
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 64,
            valuationDeviationPct: 1.4,
            recoveryRatio: 0.98,
            recoveryQuality: 'High'
        }
    },
    {
        caseId: 'HIST-MUM-103',
        microMarket: 'MM-MUM-POWAI',
        localityName: 'Powai',
        location: 'Powai, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '2 BHK',
        sizeMin: 900,
        sizeMax: 1150,
        sizeSqft: 1020,
        sizeBand: '900-1100 sqft',
        ageBucket: 'Mid-age',
        legalProfile: 'Clear',
        closedDate: '2024-06-19',
        caseAgeYears: 2.5,
        contribution: {
            confidenceDelta: 0.03,
            liquidityDelta: 0.02,
            distressDelta: -0.01
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 81,
            valuationDeviationPct: -3.2,
            recoveryRatio: 0.94,
            recoveryQuality: 'High'
        }
    },
    {
        caseId: 'HIST-MUM-104',
        microMarket: 'MM-MUM-BANDRA-W',
        localityName: 'Bandra West',
        location: 'Bandra West, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Penthouse',
        config: '3 BHK',
        sizeMin: 1400,
        sizeMax: 2100,
        sizeSqft: 1720,
        sizeBand: '1600-2200 sqft',
        ageBucket: 'Old',
        legalProfile: 'Leasehold',
        closedDate: '2023-09-22',
        caseAgeYears: 3.2,
        contribution: {
            confidenceDelta: -0.02,
            liquidityDelta: -0.01,
            distressDelta: 0.02
        },
        outcome: {
            approvalStatus: 'Approved with conditions',
            defaultStatus: 'Resolved default',
            liquidationDays: 138,
            valuationDeviationPct: -6.8,
            recoveryRatio: 0.85,
            recoveryQuality: 'Moderate'
        }
    },
    {
        caseId: 'HIST-MUM-105',
        microMarket: 'MM-MUM-GOREGAON-E',
        localityName: 'Goregaon East',
        location: 'Goregaon East, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '2 BHK',
        sizeMin: 700,
        sizeMax: 950,
        sizeSqft: 825,
        sizeBand: '700-900 sqft',
        ageBucket: 'New',
        legalProfile: 'Clear',
        closedDate: '2025-01-11',
        caseAgeYears: 1.9,
        contribution: {
            confidenceDelta: 0.04,
            liquidityDelta: 0.02,
            distressDelta: -0.01
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 69,
            valuationDeviationPct: 1.9,
            recoveryRatio: 0.95,
            recoveryQuality: 'High'
        }
    },
    {
        caseId: 'HIST-MUM-106',
        microMarket: 'MM-MUM-BANDRA-E',
        localityName: 'Bandra East',
        location: 'Bandra East, Mumbai',
        propertyType: 'Commercial',
        subtype: 'Office',
        config: 'Office',
        sizeMin: 1000,
        sizeMax: 1800,
        sizeSqft: 1350,
        sizeBand: '1300-1600 sqft',
        ageBucket: 'Mid-age',
        legalProfile: 'Clear',
        closedDate: '2024-03-04',
        caseAgeYears: 2.8,
        contribution: {
            confidenceDelta: 0.03,
            liquidityDelta: 0.01,
            distressDelta: 0
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 95,
            valuationDeviationPct: 4.1,
            recoveryRatio: 0.92,
            recoveryQuality: 'High'
        }
    },
    {
        caseId: 'HIST-MUM-107',
        microMarket: 'MM-MUM-CHEMBUR',
        localityName: 'Chembur',
        location: 'Chembur, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '1 BHK',
        sizeMin: 450,
        sizeMax: 680,
        sizeSqft: 540,
        sizeBand: 'Under 700 sqft',
        ageBucket: 'Old',
        legalProfile: 'Disputed',
        closedDate: '2022-11-18',
        caseAgeYears: 4.1,
        contribution: {
            confidenceDelta: -0.05,
            liquidityDelta: -0.03,
            distressDelta: 0.04
        },
        outcome: {
            approvalStatus: 'Rejected',
            defaultStatus: 'Defaulted',
            liquidationDays: 215,
            valuationDeviationPct: -11.4,
            recoveryRatio: 0.68,
            recoveryQuality: 'Low'
        }
    },
    {
        caseId: 'HIST-MUM-108',
        microMarket: 'MM-MUM-MALAD-W',
        localityName: 'Malad West',
        location: 'Malad West, Mumbai',
        propertyType: 'Apartment',
        subtype: 'Apartment',
        config: '2 BHK',
        sizeMin: 800,
        sizeMax: 1050,
        sizeSqft: 915,
        sizeBand: '900-1100 sqft',
        ageBucket: 'Mid-age',
        legalProfile: 'Clear',
        closedDate: '2024-08-29',
        caseAgeYears: 2.3,
        contribution: {
            confidenceDelta: 0.03,
            liquidityDelta: 0.02,
            distressDelta: -0.01
        },
        outcome: {
            approvalStatus: 'Approved',
            defaultStatus: 'Performing',
            liquidationDays: 78,
            valuationDeviationPct: 0.8,
            recoveryRatio: 0.93,
            recoveryQuality: 'High'
        }
    }
];
