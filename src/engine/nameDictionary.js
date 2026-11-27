/**
 * Local dictionary of common Indian and international first names, surnames,
 * honorifics, and physical address markers.
 * Note: Pattern and dictionary-based name/address detection is intentionally transparent
 * about limitations—uncommon or unformatted entries may not be detected.
 */

export const HONORIFICS = new Set([
  'mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'shri', 'smt', 'kumari', 'mx', 'sir', 'madam',
]);

export const FIRST_NAMES = new Set([
  // Common Indian first names
  'aarav', 'aditi', 'aditya', 'akash', 'akshay', 'amit', 'amita', 'amrita', 'anand', 'ananya',
  'anil', 'anjali', 'ankit', 'ankita', 'anurag', 'arjun', 'arun', 'asha', 'ashish', 'ashok',
  'ayush', 'bhavna', 'chaitanya', 'deepak', 'deepika', 'dev', 'divya', 'gaurav', 'geeta',
  'harish', 'harsh', 'hema', 'ishaan', 'isha', 'jaya', 'kajal', 'karan', 'kartik', 'kavita',
  'kiran', 'komal', 'krishna', 'kunal', 'lakshmi', 'madhav', 'mahesh', 'manish', 'meera',
  'mohit', 'mukesh', 'nandini', 'naveen', 'neeraj', 'neha', 'nikhil', 'nisha', 'nitin',
  'pallavi', 'pankaj', 'pooja', 'pradeep', 'prakash', 'pranav', 'prashant', 'pratik',
  'priya', 'priyanka', 'rahul', 'raj', 'rajesh', 'rakesh', 'ramesh', 'rashmi', 'ravi',
  'rekha', 'rhea', 'rishabh', 'ritu', 'rohan', 'rohit', 'sachin', 'sagar', 'sahil',
  'sakshi', 'sameer', 'sandeep', 'sanjay', 'sanjana', 'santosh', 'sarah', 'satish',
  'saurabh', 'shreya', 'shweta', 'siddharth', 'simran', 'sneha', 'sonal', 'sonia',
  'subham', 'shubham', 'sudhir', 'sujata', 'sumit', 'sunil', 'sunita', 'suraj', 'suresh',
  'swati', 'tanvi', 'tarun', 'tushar', 'uma', 'vaibhav', 'vandana', 'varun', 'vidya',
  'vijay', 'vikas', 'vikram', 'vinay', 'vineet', 'vipin', 'vishal', 'vivek', 'yash',
  'yogesh', 'zoya', 'farhan', 'imran', 'irfan', 'kabir', 'salman', 'sana', 'tariq',
  // Common international first names
  'aaron', 'abigail', 'adam', 'alex', 'alexander', 'alice', 'amanda', 'amber', 'amy',
  'andrew', 'angela', 'anna', 'anthony', 'ashley', 'austin', 'benjamin', 'brandon',
  'brian', 'brittany', 'carlos', 'charles', 'charlotte', 'chloe', 'chris', 'christian',
  'christopher', 'claire', 'daniel', 'david', 'diana', 'dylan', 'edward', 'elena',
  'elizabeth', 'emily', 'emma', 'eric', 'ethan', 'eva', 'grace', 'hannah', 'henry',
  'isabella', 'jack', 'jacob', 'james', 'jason', 'jennifer', 'jessica', 'john',
  'jonathan', 'jordan', 'joseph', 'joshua', 'julia', 'justin', 'katherine', 'kevin',
  'laura', 'lauren', 'liam', 'lisa', 'lucas', 'mark', 'maria', 'mary', 'matthew',
  'megan', 'michael', 'michelle', 'nathan', 'nicholas', 'nicole', 'noah', 'oliver',
  'olivia', 'patricia', 'patrick', 'paul', 'peter', 'rachel', 'rebecca', 'richard',
  'robert', 'ryan', 'samantha', 'samuel', 'sandra', 'scott', 'sean', 'sophia',
  'stephanie', 'steven', 'susan', 'taylor', 'thomas', 'tyler', 'victoria', 'william',
]);

export const LAST_NAMES = new Set([
  // Common Indian surnames
  'agarwal', 'agrawal', 'ahluwalia', 'ahuja', 'anand', 'arora', 'awasthi', 'bajaj',
  'banerjee', 'bansal', 'bhat', 'bhatia', 'bhatt', 'bhattacharya', 'bisht', 'bose',
  'chandra', 'chatterjee', 'chaudhary', 'chauhan', 'chawla', 'chopra', 'choudhary',
  'das', 'dasgupta', 'datta', 'dave', 'desai', 'deshmukh', 'dev', 'dhar', 'dhillon',
  'dixit', 'dubey', 'dutta', 'gandhi', 'ganguly', 'garg', 'ghosh', 'gill', 'goel',
  'goyal', 'gupta', 'iyer', 'iyengar', 'jain', 'jaiswal', 'jha', 'joshi', 'kapoor',
  'kaur', 'khan', 'khanna', 'khatri', 'kulkarni', 'kumar', 'lal', 'mahajan', 'malhotra',
  'malik', 'mehta', 'menon', 'mishra', 'mitra', 'mittal', 'modi', 'mukherjee', 'nair',
  'nanda', 'narayan', 'naik', 'nayak', 'nigam', 'oberoi', 'pandey', 'parekh', 'parikh',
  'patel', 'pathak', 'patil', 'pillai', 'prasad', 'puri', 'raheja', 'rai', 'rajput',
  'ramachandran', 'rao', 'rastogi', 'rathore', 'rawat', 'reddy', 'roy', 'saha', 'sahni',
  'saini', 'saxena', 'sen', 'sethi', 'shah', 'sharma', 'shetty', 'shinde', 'shukla',
  'singh', 'singhania', 'sinha', 'solanki', 'soni', 'srivastava', 'subramanian', 'suri',
  'tiwari', 'tripathi', 'trivedi', 'tyagi', 'upadhyay', 'varma', 'verma', 'yadav',
  // Common international surnames
  'adams', 'allen', 'anderson', 'baker', 'brown', 'campbell', 'carter', 'clark',
  'collins', 'cooper', 'davis', 'edwards', 'evans', 'flores', 'garcia', 'gonzalez',
  'green', 'hall', 'harris', 'hernandez', 'hill', 'jackson', 'johnson', 'jones',
  'king', 'lee', 'lewis', 'lopez', 'martin', 'martinez', 'miller', 'mitchell',
  'moore', 'morgan', 'morris', 'murphy', 'nelson', 'nguyen', 'parker', 'patterson',
  'perez', 'phillips', 'powell', 'ramirez', 'reed', 'richardson', 'rivera', 'roberts',
  'robinson', 'rodriguez', 'rogers', 'ross', 'russell', 'sanchez', 'sanders', 'scott',
  'smith', 'stewart', 'sullivan', 'taylor', 'thomas', 'thompson', 'torres', 'turner',
  'walker', 'ward', 'watson', 'white', 'williams', 'wilson', 'wood', 'wright', 'young',
]);

export const NAME_CONTEXT_LABELS = [
  'full name', 'name', 'customer name', 'applicant name', 'employee name',
  'patient name', 'contact person', 'contact name', 'account holder',
  'beneficiary', 'cardholder', 'user', 'employee', 'applicant', 'customer',
  'signed by', 'reported by', 'owner', 'lead', 'manager',
];

export const ADDRESS_MARKERS = [
  'flat', 'apt', 'apartment', 'house', 'h\\.no', 'plot', 'sector', 'block',
  'phase', 'floor', 'tower', 'wing', 'building', 'bldg', 'street', 'st',
  'road', 'rd', 'lane', 'ln', 'avenue', 'ave', 'marg', 'nagar', 'colony',
  'vihar', 'enclave', 'layout', 'cross', 'main', 'village', 'taluk', 'dist',
  'park', 'plaza', 'complex', 'residency', 'heights', 'society',
];

export const INDIAN_CITIES_STATES = [
  'bengaluru', 'bangalore', 'mumbai', 'delhi', 'new delhi', 'hyderabad',
  'chennai', 'kolkata', 'pune', 'ahmedabad', 'jaipur', 'lucknow', 'surat',
  'kanpur', 'nagpur', 'indore', 'thane', 'bhopal', 'patna', 'vadodara',
  'ghaziabad', 'noida', 'gurugram', 'gurgaon', 'chandigarh', 'kochi',
  'coimbatore', 'visakhapatnam', 'mysuru', 'bhubaneswar', 'guwahati',
  'maharashtra', 'karnataka', 'tamil nadu', 'telangana', 'kerala',
  'uttar pradesh', 'gujarat', 'rajasthan', 'west bengal', 'haryana', 'punjab',
];
