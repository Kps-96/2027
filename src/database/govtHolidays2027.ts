/**
 * Government holidays for 2027 — Central Government gazetted list
 * (Govt of India, DoPT 2027) merged with the Tamil Nadu Government
 * public holidays list (G.O. (Ms.) No. 613, dated 6 Oct 2026).
 *
 * One entry per date (27 dates). Where both lists share a date the
 * names are combined. Where the same festival falls one day apart
 * between the two lists (Muharram, Diwali/Deepavali), the Tamil Nadu
 * date is used. `tentative` marks festivals whose date depends
 * on moon sighting (Id-ul-Fitr, Bakrid, Muharram, Milad-un-Nabi) —
 * the government can shift these by a day.
 */
export interface GovtHoliday2027 {
  date: string; // YYYY-MM-DD
  label: string;
  tentative?: boolean;
}

export const GOVT_HOLIDAYS_2027: GovtHoliday2027[] = [
  { date: '2027-01-01', label: "New Year's Day" },
  { date: '2027-01-15', label: 'Pongal' },
  { date: '2027-01-16', label: 'Thiruvalluvar Day' },
  { date: '2027-01-17', label: 'Uzhavar Thirunal' },
  { date: '2027-01-22', label: 'Thai Poosam' },
  { date: '2027-01-26', label: 'Republic Day' },
  { date: '2027-03-10', label: "Id-ul-Fitr (Ramzan)", tentative: true },
  { date: '2027-03-23', label: 'Holi' },
  { date: '2027-03-26', label: 'Good Friday' },
  { date: '2027-04-01', label: 'Annual Closing of Accounts (banks only)' },
  { date: '2027-04-07', label: "Telugu New Year's Day" },
  { date: '2027-04-14', label: 'Tamil New Year & Dr. B. R. Ambedkar Birthday' },
  { date: '2027-04-15', label: 'Ram Navami' },
  { date: '2027-04-19', label: 'Mahavir Jayanti' },
  { date: '2027-05-01', label: 'May Day' },
  { date: '2027-05-17', label: 'Bakrid (Id-ul-Zuha)', tentative: true },
  { date: '2027-05-20', label: 'Buddha Purnima' },
  { date: '2027-06-15', label: 'Muharram', tentative: true },
  { date: '2027-08-15', label: 'Independence Day & Milad-un-Nabi', tentative: true },
  { date: '2027-08-25', label: 'Janmashtami (Krishna Jayanthi)' },
  { date: '2027-09-04', label: 'Vinayakar Chathurthi' },
  { date: '2027-10-02', label: 'Mahatma Gandhi Jayanti' },
  { date: '2027-10-08', label: 'Ayutha Pooja' },
  { date: '2027-10-09', label: 'Dussehra (Vijaya Dasami)' },
  { date: '2027-10-28', label: 'Deepavali' },
  { date: '2027-11-14', label: "Guru Nanak's Birthday" },
  { date: '2027-12-25', label: 'Christmas' },
];
