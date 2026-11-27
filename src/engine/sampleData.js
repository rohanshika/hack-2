/**
 * Synthetic demonstration datasets (plain text and CSV) containing realistic
 * Indian and global PII patterns for zero-risk evaluation.
 * All identities, Aadhaar/PAN/Card numbers, and credentials are 100% synthetic.
 */

export const SAMPLE_TEXT_DATA = `=== INCIDENT TICKET #PG-2026-4091 (SYNTHETIC DEMO) ===
Reported By: Rohan Sharma
Customer Email: rohan.sharma94@gmail.com
Alternate Contact: +91 98765 43210 | Office: 022-24567890
Address: Flat 402, Lotus Residency, 14th Cross Road, Indiranagar, Bengaluru, Karnataka - 560038

KYC & Identity Verification:
Aadhaar Number: 4991 1866 5246
PAN Number: ABCDE1234F
Passport No: K4829103

Payment & Banking Details:
Primary Card: 4532-0151-1283-0366
Account Number: 309812457812
IFSC Code: HDFC0001234
UPI Handle: rohan.sharma@okicici

Infrastructure & Application Logs:
Client IP: 192.168.14.88
Session Callback: https://portal.example.org/auth/callback?token=eyJhbGciOiJIUzI1NiJ9&email=rohan.sharma94@gmail.com
Service API Key: sk-proj-94Kx7mPqR2vL8nT5wZ3cB6yH1jD4fG
Temp Password: password=DemoPass#2026!

Secondary Contact:
Applicant Name: Priya Nair (priya.nair@outlook.com, +91-9123456780)
Address: Plot 27, Sector 18, Gurugram, Haryana 122015
UPI: priyanair@ybl | PAN: BNZPM2501F`;

export const SAMPLE_CSV_DATA = `record_id,full_name,email,phone,aadhaar,pan,ifsc,upi_id,ip_address,address
101,Aarav Verma,aarav.verma@gmail.com,+91 98201 11223,2341 5678 9120,ABCPV4321K,SBIN0004567,aarav.v@oksbi,10.24.55.12,"Flat 12B, Green Park Colony, New Delhi 110016"
102,Ananya Iyer,ananya.iyer@yahoo.co.in,+91-9845098765,4991 1866 5246,BGTPI9087M,ICIC0000104,ananya.iyer@okicici,172.16.40.9,"45 MG Road, Indiranagar, Bengaluru 560001"
103,Vikram Patel,vikram.patel@company.in,9765432109,5432 8765 1099,CDHPP7712R,HDFC0000240,vpatel@paytm,203.0.113.45,"Plot 8, CG Road, Navrangpura, Ahmedabad 380009"`;
