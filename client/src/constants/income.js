export const INCOME_RANGES = [
  { label: '10,000 and below', value: 10000 },
  { label: '10,001 - 15,000', value: 15000 },
  { label: '15,001 - 20,000', value: 20000 },
  { label: '20,001 - 30,000', value: 30000 },
  { label: '30,001 - 50,000', value: 50000 },
  { label: '50,001 - 100,000', value: 100000 },
  { label: '100,001 - 150,000', value: 150000 },
  { label: '150,000 above', value: 9999999 }
];

export const getIncomeRangeLabel = (value) => {
  if (value === null || value === undefined || value === '') return 'Not Specified';
  const numValue = Number(value);
  const range = INCOME_RANGES.find(r => r.value === numValue);
  return range ? range.label : `₱${numValue.toLocaleString()}`;
};
