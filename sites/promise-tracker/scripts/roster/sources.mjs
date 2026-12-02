// Official source URLs for the roster build. Retrieval dates are recorded at
// build time. These are public datasets and pages, not secrets.

export const RETRIEVED = '2026-11-22';

export const SOURCES = {
  legislatorsCurrent: {
    url: 'https://unitedstates.github.io/congress-legislators/legislators-current.json',
    publisher: 'unitedstates/congress-legislators',
    title: 'Current members of Congress (legislators-current.json)',
  },
  legislatorsHistorical: {
    url: 'https://unitedstates.github.io/congress-legislators/legislators-historical.json',
    publisher: 'unitedstates/congress-legislators',
    title: 'Historical members of Congress (legislators-historical.json)',
  },
  legislatorsSocial: {
    url: 'https://unitedstates.github.io/congress-legislators/legislators-social-media.json',
    publisher: 'unitedstates/congress-legislators',
    title: 'Congressional social media accounts (legislators-social-media.json)',
  },
  senateContacts: {
    url: 'https://www.senate.gov/general/contact_information/senators_cfm.xml',
    publisher: 'U.S. Senate',
    title: 'Senate official senator contact list (XML)',
  },
  houseMemberData: {
    url: 'https://clerk.house.gov/xml/lists/MemberData.xml',
    publisher: 'Clerk of the U.S. House of Representatives',
    title: 'House MemberData.xml (119th Congress)',
  },
  imagesReadme: {
    url: 'https://github.com/unitedstates/images/blob/gh-pages/README.md',
    publisher: 'unitedstates/images',
    title: 'Public-domain member photos (GPO Member Guide); URL pattern congress/450x550/{bioguide}.jpg',
  },
  imagesTree: {
    url: 'https://api.github.com/repos/unitedstates/images/git/trees/gh-pages?recursive=1',
    publisher: 'unitedstates/images',
    title: 'Git tree of available congress photo files',
  },
  photoUrl: (bioguide) => `https://unitedstates.github.io/images/congress/450x550/${bioguide}.jpg`,
  zctaCd119: {
    url: 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_zcta520_natl.txt',
    publisher: 'U.S. Census Bureau',
    title: 'National 119th Congressional District to 2020 ZCTA relationship file',
    documentation: 'https://www.census.gov/geographies/reference-files/2020/geo/relationship-files.html',
    layout: 'https://www.census.gov/programs-surveys/geography/technical-documentation/records-layout/2020-CD-SLD-record-layout.html',
  },
  nycYourGovernment: {
    url: 'https://www.nyc.gov/main/your-government',
    publisher: 'City of New York',
    title: 'Understanding local government in NYC',
  },
  nycMayorsOffice: {
    url: 'https://www.nyc.gov/mayors-office',
    publisher: 'Office of the Mayor of New York City',
    title: 'Official site of NYC Mayor Zohran Mamdani',
  },
  nycMayorsContact: {
    url: 'https://www.nyc.gov/mayors-office/contact-the-mayor',
    publisher: 'Office of the Mayor of New York City',
    title: 'Contact the Mayor',
  },
  nycMayorInaugural: {
    url: 'https://www.nyc.gov/mayors-office/news/2026/01/mayor-zohran-mamdani-inaugural-address',
    publisher: 'Office of the Mayor of New York City',
    title: 'Mayor Zohran Mamdani inaugural address',
  },
  nycMayorsGreenBook: {
    url: 'https://www.nyc.gov/site/dcas/about/green-book-mayors-of-the-city-of-new-york.page',
    publisher: 'NYC Department of Citywide Administrative Services',
    title: 'Green Book — Mayors of the City of New York',
  },
  nycAdamsSworn: {
    url: 'https://www.nyc.gov/mayors-office/news/2022/01/eric-l-adams-sworn-as-110th-mayor-new-york-city',
    publisher: 'Office of the Mayor of New York City',
    title: 'Eric L. Adams Sworn in as 110th Mayor of New York City',
  },
  nycDeBlasioJanuary2014Schedule: {
    url: 'https://www.nyc.gov/assets/home/downloads/pdf/schedules/mayors_monthly_schedule_201401.pdf',
    publisher: 'Office of the Mayor of New York City',
    title: 'Mayor’s Monthly Schedule, January 2014',
  },
  // Official term-date source (replaces the earlier Wikipedia citation).

  nycAdvocate: {
    url: 'https://advocate.nyc.gov/',
    publisher: 'Office of the New York City Public Advocate',
    title: 'Office of the New York City Public Advocate',
  },
  nycComptroller: {
    url: 'https://comptroller.nyc.gov/',
    publisher: 'Office of the New York City Comptroller',
    title: 'Office of the New York City Comptroller',
  },
  nycComptrollerAbout: {
    url: 'https://comptroller.nyc.gov/about/about-mark-levine/',
    publisher: 'Office of the New York City Comptroller',
    title: 'About Mark Levine',
  },
  nycComptrollerContact: {
    url: 'https://comptroller.nyc.gov/about/contact-our-office/',
    publisher: 'Office of the New York City Comptroller',
    title: 'Contact our office',
  },
  nycCouncilDistricts: {
    url: 'https://council.nyc.gov/districts/',
    publisher: 'New York City Council',
    title: 'Council Members & Districts (as listed 2026-11-22; print page dated November 21, 2026)',
  },
  nycCouncilPrint: {
    url: 'https://council.nyc.gov/districts/print/',
    publisher: 'New York City Council',
    title: 'Print Council Members & Districts, Council Members as of November 21, 2026',
  },
  nycGreenBookSi: {
    url: 'https://a856-gbol.nyc.gov/GBOLWebsite/GreenBook/Details?orgId=2897',
    publisher: 'City of New York Green Book',
    title: 'Staten Island Borough President directory entry (official URL www.statenislandusa.com)',
  },
  boroughSites: {
    bronx: 'https://bronxboropres.nyc.gov/',
    brooklyn: 'https://www.brooklynbp.nyc.gov/',
    manhattan: 'https://www.manhattanbp.nyc.gov/',
    queens: 'https://www.queensbp.nyc.gov/',
    'staten-island': 'https://www.statenislandusa.com/',
  },
};

/** 118th Congress (post-2020 maps) began on this date. */
export const POST_2020_MAPS_START = '2023-01-03';

export const TERRITORIES = {
  DC: { office: 'Delegate to the U.S. House', chamberRole: 'delegate' },
  AS: { office: 'Delegate to the U.S. House', chamberRole: 'delegate' },
  GU: { office: 'Delegate to the U.S. House', chamberRole: 'delegate' },
  MP: { office: 'Delegate to the U.S. House', chamberRole: 'delegate' },
  VI: { office: 'Delegate to the U.S. House', chamberRole: 'delegate' },
  PR: { office: 'Resident Commissioner to the U.S. House', chamberRole: 'resident-commissioner' },
};

export const STATE_FIPS = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT',
  '10': 'DE', '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL',
  '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD',
  '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE',
  '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND',
  '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI', '45': 'SC', '46': 'SD',
  '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV',
  '55': 'WI', '56': 'WY', '60': 'AS', '66': 'GU', '69': 'MP', '72': 'PR', '78': 'VI',
};
