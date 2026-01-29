-- Seed Salary Data for existing profiles if they don't have one
INSERT INTO public.employee_salaries (user_id, ctc, basic, hra, allowances, deductions, net_salary)
SELECT 
  id, 
  1200000, -- 12 LPA (Default)
  50000,   -- Basic
  20000,   -- HRA
  '{"Transport": 5000, "Medical": 5000}'::jsonb, -- Allowances
  '{"PF": 3600, "Tax": 1400}'::jsonb, -- Deductions
  75000 -- Net Monthly
FROM public.profiles
WHERE id NOT IN (SELECT user_id FROM public.employee_salaries);

-- Generate Sample Payslips for the current month for all employees with salaries
-- This ensures the user sees something immediately in "My Payslips" and "Payroll"
INSERT INTO public.payslips (employee_id, month, year, net_amount, status, salary_snapshot)
SELECT 
  es.user_id,
  TRIM(TO_CHAR(NOW(), 'Month')), -- e.g., 'January'
  CAST(TO_CHAR(NOW(), 'YYYY') AS INTEGER), -- e.g., 2026
  es.net_salary,
  'Pending',
  jsonb_build_object(
    'basic', es.basic,
    'hra', es.hra,
    'allowances', es.allowances,
    'deductions', es.deductions
  )
FROM public.employee_salaries es
WHERE NOT EXISTS (
    SELECT 1 FROM public.payslips p 
    WHERE p.employee_id = es.user_id 
    AND p.month = TRIM(TO_CHAR(NOW(), 'Month')) 
    AND p.year = CAST(TO_CHAR(NOW(), 'YYYY') AS INTEGER)
);
