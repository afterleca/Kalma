export interface ZillaDivisionGroup {
  division: string;
  zillas: string[];
}

/**
 * Complete official list of all 64 Zillas (Districts) of Bangladesh across all 8 Divisions.
 */
export const BANGLADESH_DIVISIONS: ZillaDivisionGroup[] = [
  {
    division: 'Dhaka Division',
    zillas: [
      'Dhaka',
      'Faridpur',
      'Gazipur',
      'Gopalganj',
      'Kishoreganj',
      'Madaripur',
      'Manikganj',
      'Munshiganj',
      'Narayanganj',
      'Narsingdi',
      'Rajbari',
      'Shariatpur',
      'Tangail',
    ],
  },
  {
    division: 'Chattogram Division',
    zillas: [
      'Bandarban',
      'Brahmanbaria',
      'Chandpur',
      'Chattogram',
      "Cox's Bazar",
      'Cumilla',
      'Feni',
      'Khagrachhari',
      'Lakshmipur',
      'Noakhali',
      'Rangamati',
    ],
  },
  {
    division: 'Rajshahi Division',
    zillas: [
      'Bogura',
      'Chapainawabganj',
      'Joypurhat',
      'Naogaon',
      'Natore',
      'Pabna',
      'Rajshahi',
      'Sirajganj',
    ],
  },
  {
    division: 'Khulna Division',
    zillas: [
      'Bagerhat',
      'Chuadanga',
      'Jashore',
      'Jhenaidah',
      'Khulna',
      'Kushtia',
      'Magura',
      'Meherpur',
      'Narail',
      'Satkhira',
    ],
  },
  {
    division: 'Barishal Division',
    zillas: [
      'Barguna',
      'Barishal',
      'Bhola',
      'Jhalokati',
      'Patuakhali',
      'Pirojpur',
    ],
  },
  {
    division: 'Sylhet Division',
    zillas: [
      'Habiganj',
      'Moulvibazar',
      'Sunamganj',
      'Sylhet',
    ],
  },
  {
    division: 'Rangpur Division',
    zillas: [
      'Dinajpur',
      'Gaibandha',
      'Kurigram',
      'Lalmonirhat',
      'Nilphamari',
      'Panchagarh',
      'Rangpur',
      'Thakurgaon',
    ],
  },
  {
    division: 'Mymensingh Division',
    zillas: [
      'Jamalpur',
      'Mymensingh',
      'Netrokona',
      'Sherpur',
    ],
  },
];

export const ALL_BANGLADESH_ZILLAS: string[] = BANGLADESH_DIVISIONS.flatMap(
  (group) => group.zillas
);

export const DHAKA_METRO_ZILLAS = new Set<string>([
  'Dhaka',
  'Gazipur',
  'Narayanganj',
]);
