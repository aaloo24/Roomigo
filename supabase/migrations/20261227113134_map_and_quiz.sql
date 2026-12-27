-- Map and compatibility (stage 2, step 2): where areas, rooms and well-known places are, distances, and the roommate
-- quiz with its part in the score.

-- Distance in kilometres in a straight line. Flat-earth sums are exact enough inside one city. No fixed search_path, so
-- that Postgres can build it into the query; it uses only built-in functions.
create function private.km(p_lat_a numeric, p_lng_a numeric, p_lat_b numeric, p_lng_b numeric) returns numeric
language sql immutable as $$
  select sqrt(power((p_lat_a - p_lat_b)::double precision * 111.2, 2)
    + power((p_lng_a - p_lng_b)::double precision * 111.2 * cos(radians(p_lat_a::double precision)), 2))::numeric
$$;

alter table public.localities add column lat numeric(7, 4), add column lng numeric(7, 4);

-- Places people travel to every day. Positions: © OpenStreetMap contributors, Open Database License.
create table public.places (
  id smallint generated always as identity primary key,
  city text not null,
  kind text not null check (kind in ('metro', 'college', 'office')),
  name text not null,
  lat numeric(7, 4) not null,
  lng numeric(7, 4) not null,
  unique (city, kind, name)
);

update public.localities l set lat = v.lat, lng = v.lng
from (values
  ('North Campus', 28.6891, 77.2135),
  ('Kamla Nagar', 28.6807, 77.2040),
  ('Mukherjee Nagar', 28.7113, 77.2150),
  ('GTB Nagar', 28.6981, 77.2064),
  ('Model Town', 28.7073, 77.1885),
  ('Pitampura', 28.6995, 77.1301),
  ('Rohini', 28.7162, 77.1171),
  ('Karol Bagh', 28.6530, 77.1890),
  ('Rajinder Nagar', 28.6397, 77.1834),
  ('Patel Nagar', 28.6496, 77.1644),
  ('Connaught Place', 28.6318, 77.2194),
  ('Satya Niketan', 28.5875, 77.1690),
  ('Munirka', 28.5569, 77.1750),
  ('Hauz Khas', 28.5536, 77.1948),
  ('Green Park', 28.5564, 77.2039),
  ('Malviya Nagar', 28.5339, 77.2125),
  ('Saket', 28.5244, 77.2137),
  ('Lajpat Nagar', 28.5661, 77.2433),
  ('Greater Kailash', 28.5559, 77.2438),
  ('Kalkaji', 28.5469, 77.2588),
  ('Vasant Kunj', 28.5292, 77.1541),
  ('Chhatarpur', 28.5038, 77.1830),
  ('Dwarka', 28.6007, 77.0429),
  ('Janakpuri', 28.6219, 77.0875),
  ('Rajouri Garden', 28.6451, 77.1239),
  ('Uttam Nagar', 28.6215, 77.0611),
  ('Laxmi Nagar', 28.6360, 77.2751),
  ('Mayur Vihar', 28.6099, 77.2926),
  ('Preet Vihar', 28.6354, 77.2899),
  ('DLF Phase 1 to 5', 28.4765, 77.0902),
  ('Cyber City', 28.4963, 77.0892),
  ('MG Road', 28.4796, 77.0799),
  ('Sohna Road', 28.4129, 77.0440),
  ('Golf Course Road', 28.4464, 77.1005),
  ('Sector 14 and Old Gurugram', 28.4738, 77.0472),
  ('Sector 15 to 18', 28.5781, 77.3178),
  ('Sector 50 to 52', 28.5857, 77.3752),
  ('Sector 62', 28.6211, 77.3643),
  ('Sector 76 to 78', 28.5653, 77.3796),
  ('Sector 125 to 137', 28.5250, 77.3650),
  ('Knowledge Park', 28.4650, 77.4920),
  ('Pari Chowk', 28.4631, 77.5081),
  ('Greater Noida West', 28.6105, 77.4254),
  ('Indirapuram', 28.6393, 77.3700),
  ('Vaishali', 28.6472, 77.3347),
  ('Raj Nagar Extension', 28.7045, 77.4290),
  ('Faridabad Old and NIT', 28.4050, 77.3100),
  ('Greater Faridabad', 28.3902, 77.3390)
) as v (name, lat, lng) where l.city = 'Delhi NCR' and l.name = v.name;

insert into public.places (city, kind, name, lat, lng) values
  ('Delhi NCR', 'college', 'AIIMS', 28.5674, 77.2096),
  ('Delhi NCR', 'college', 'ABES Engineering College', 28.6338, 77.4458),
  ('Delhi NCR', 'college', 'Acharya Narendra Dev College', 28.5391, 77.2643),
  ('Delhi NCR', 'college', 'AKGEC, Ghaziabad', 28.6757, 77.5029),
  ('Delhi NCR', 'college', 'Ambedkar University Delhi', 28.6634, 77.2336),
  ('Delhi NCR', 'college', 'Amity University, Noida', 28.5432, 77.3327),
  ('Delhi NCR', 'college', 'Amity University, Gurugram', 28.3174, 76.9156),
  ('Delhi NCR', 'college', 'Army Institute of Management and Technology', 28.4417, 77.5085),
  ('Delhi NCR', 'college', 'Aryabhatta College', 28.5788, 77.1618),
  ('Delhi NCR', 'college', 'ARSD College', 28.5911, 77.1670),
  ('Delhi NCR', 'college', 'Bennett University', 28.4506, 77.5839),
  ('Delhi NCR', 'college', 'BIMTECH, Greater Noida', 28.4580, 77.4950),
  ('Delhi NCR', 'college', 'College of Art', 28.6237, 77.2381),
  ('Delhi NCR', 'college', 'College of Vocational Studies', 28.5336, 77.2268),
  ('Delhi NCR', 'college', 'Daulat Ram College', 28.6886, 77.2050),
  ('Delhi NCR', 'college', 'DCAC', 28.5779, 77.1845),
  ('Delhi NCR', 'college', 'Deen Dayal Upadhyaya College', 28.6059, 77.0382),
  ('Delhi NCR', 'college', 'Delhi School of Economics', 28.6848, 77.2084),
  ('Delhi NCR', 'college', 'Delhi Technological University (DTU)', 28.7508, 77.1163),
  ('Delhi NCR', 'college', 'Deshbandhu College', 28.5398, 77.2556),
  ('Delhi NCR', 'college', 'DPSRU', 28.5170, 77.2242),
  ('Delhi NCR', 'college', 'DU Faculty of Law', 28.6874, 77.2141),
  ('Delhi NCR', 'college', 'DU South Campus', 28.5894, 77.1695),
  ('Delhi NCR', 'college', 'Faculty of Management Studies (FMS)', 28.6838, 77.2084),
  ('Delhi NCR', 'college', 'Galgotias University', 28.3671, 77.5405),
  ('Delhi NCR', 'college', 'Gargi College', 28.5549, 77.2182),
  ('Delhi NCR', 'college', 'Gautam Buddha University', 28.4217, 77.5254),
  ('Delhi NCR', 'college', 'GD Goenka University', 28.2641, 77.0648),
  ('Delhi NCR', 'college', 'GL Bajaj Institute', 28.4729, 77.4895),
  ('Delhi NCR', 'college', 'GNIOT, Greater Noida', 28.4612, 77.4952),
  ('Delhi NCR', 'college', 'Hansraj College', 28.6798, 77.2096),
  ('Delhi NCR', 'college', 'Hindu College', 28.6838, 77.2112),
  ('Delhi NCR', 'college', 'IGDTUW', 28.6645, 77.2326),
  ('Delhi NCR', 'college', 'IGNOU', 28.4956, 77.2041),
  ('Delhi NCR', 'college', 'IIIT Delhi', 28.5456, 77.2732),
  ('Delhi NCR', 'college', 'IILM University, Greater Noida', 28.4609, 77.4906),
  ('Delhi NCR', 'college', 'IILM University, Gurugram', 28.4333, 77.1025),
  ('Delhi NCR', 'college', 'IIM Lucknow, Noida Campus', 28.6230, 77.3572),
  ('Delhi NCR', 'college', 'IIT Delhi', 28.5450, 77.1892),
  ('Delhi NCR', 'college', 'Indraprastha College for Women', 28.6805, 77.2253),
  ('Delhi NCR', 'college', 'Institute of Home Economics', 28.5466, 77.2065),
  ('Delhi NCR', 'college', 'IP University (GGSIPU), Dwarka', 28.5953, 77.0190),
  ('Delhi NCR', 'college', 'J.C. Bose University (YMCA), Faridabad', 28.3673, 77.3171),
  ('Delhi NCR', 'college', 'Jamia Hamdard', 28.5154, 77.2503),
  ('Delhi NCR', 'college', 'Jamia Millia Islamia', 28.5585, 77.2812),
  ('Delhi NCR', 'college', 'Jawaharlal Nehru University (JNU)', 28.5402, 77.1646),
  ('Delhi NCR', 'college', 'Jaypee Institute (JIIT), Sector 62', 28.6300, 77.3721),
  ('Delhi NCR', 'college', 'Jesus and Mary College', 28.5944, 77.1784),
  ('Delhi NCR', 'college', 'JSS Academy, Noida', 28.6125, 77.3590),
  ('Delhi NCR', 'college', 'Kamala Nehru College', 28.5557, 77.2164),
  ('Delhi NCR', 'college', 'KCC Institute, Greater Noida', 28.4713, 77.4936),
  ('Delhi NCR', 'college', 'Keshav Mahavidyalaya', 28.6881, 77.1198),
  ('Delhi NCR', 'college', 'KIET, Ghaziabad', 28.7524, 77.4990),
  ('Delhi NCR', 'college', 'Kirori Mal College', 28.6829, 77.2079),
  ('Delhi NCR', 'college', 'Lady Hardinge Medical College', 28.6347, 77.2127),
  ('Delhi NCR', 'college', 'Lady Irwin College', 28.6266, 77.2369),
  ('Delhi NCR', 'college', 'Lady Shri Ram College (LSR)', 28.5599, 77.2380),
  ('Delhi NCR', 'college', 'Maharaja Agrasen Institute (MAIT)', 28.7196, 77.0662),
  ('Delhi NCR', 'college', 'Maitreyi College', 28.5921, 77.1772),
  ('Delhi NCR', 'college', 'Manav Rachna, Faridabad', 28.4502, 77.2856),
  ('Delhi NCR', 'college', 'Mata Sundri College', 28.6333, 77.2340),
  ('Delhi NCR', 'college', 'Maulana Azad Medical College', 28.6357, 77.2389),
  ('Delhi NCR', 'college', 'MDI Gurgaon', 28.4721, 77.0590),
  ('Delhi NCR', 'college', 'Miranda House', 28.6926, 77.2101),
  ('Delhi NCR', 'college', 'Motilal Nehru College', 28.5774, 77.1609),
  ('Delhi NCR', 'college', 'National Law University, Delhi', 28.5996, 77.0243),
  ('Delhi NCR', 'college', 'NIET, Greater Noida', 28.4628, 77.4908),
  ('Delhi NCR', 'college', 'NIFT Delhi', 28.5562, 77.2083),
  ('Delhi NCR', 'college', 'Noida International University', 28.3739, 77.5413),
  ('Delhi NCR', 'college', 'NSUT, Dwarka', 28.6109, 77.0385),
  ('Delhi NCR', 'college', 'Rajguru College', 28.5984, 77.3226),
  ('Delhi NCR', 'college', 'Ram Lal Anand College', 28.5786, 77.1612),
  ('Delhi NCR', 'college', 'Ramjas College', 28.6855, 77.2066),
  ('Delhi NCR', 'college', 'RKGIT, Ghaziabad', 28.7006, 77.4404),
  ('Delhi NCR', 'college', 'SGGSCC, Pitampura', 28.6975, 77.1526),
  ('Delhi NCR', 'college', 'SGTB Khalsa College', 28.6947, 77.2087),
  ('Delhi NCR', 'college', 'Shaheed Bhagat Singh College', 28.5348, 77.2269),
  ('Delhi NCR', 'college', 'Sharda University', 28.4734, 77.4829),
  ('Delhi NCR', 'college', 'Shiv Nadar University', 28.5257, 77.5745),
  ('Delhi NCR', 'college', 'Shri Ram College of Commerce (SRCC)', 28.6903, 77.2056),
  ('Delhi NCR', 'college', 'Shyama Prasad Mukherji College', 28.6727, 77.1269),
  ('Delhi NCR', 'college', 'South Asian University', 28.4850, 77.2010),
  ('Delhi NCR', 'college', 'Sri Aurobindo College', 28.5328, 77.2043),
  ('Delhi NCR', 'college', 'Sri Venkateswara College', 28.5888, 77.1670),
  ('Delhi NCR', 'college', 'SSCBS, Rohini', 28.7327, 77.1190),
  ('Delhi NCR', 'college', 'St. Stephen''s College', 28.6861, 77.2115),
  ('Delhi NCR', 'college', 'Sushant University, Gurugram', 28.4301, 77.1116),
  ('Delhi NCR', 'college', 'The NorthCap University', 28.5042, 77.0490),
  ('Delhi NCR', 'college', 'Zakir Husain Delhi College', 28.6397, 77.2301),
  ('Delhi NCR', 'office', 'Aerocity', 28.5488, 77.1208),
  ('Delhi NCR', 'office', 'Bhikaji Cama Place', 28.5686, 77.1877),
  ('Delhi NCR', 'office', 'Candor TechSpace, Sector 21 Gurugram', 28.5096, 77.0715),
  ('Delhi NCR', 'office', 'Connaught Place', 28.6318, 77.2194),
  ('Delhi NCR', 'office', 'Cyber City and Cyber Hub', 28.4963, 77.0892),
  ('Delhi NCR', 'office', 'Film City, Noida Sector 16A', 28.5781, 77.3178),
  ('Delhi NCR', 'office', 'Golf Course Road', 28.4464, 77.1005),
  ('Delhi NCR', 'office', 'IMT Manesar', 28.3672, 76.9207),
  ('Delhi NCR', 'office', 'Jasola District Centre', 28.5382, 77.2833),
  ('Delhi NCR', 'office', 'Nehru Place', 28.5498, 77.2555),
  ('Delhi NCR', 'office', 'Netaji Subhash Place', 28.6925, 77.1501),
  ('Delhi NCR', 'office', 'Noida Electronic City', 28.6283, 77.3750),
  ('Delhi NCR', 'office', 'Noida Sector 62', 28.6211, 77.3643),
  ('Delhi NCR', 'office', 'Noida Sector 125 to 127', 28.5368, 77.3441),
  ('Delhi NCR', 'office', 'Noida Sector 132 to 135', 28.5175, 77.3766),
  ('Delhi NCR', 'office', 'Noida Sector 142', 28.4990, 77.4128),
  ('Delhi NCR', 'office', 'Noida SEZ', 28.5356, 77.3968),
  ('Delhi NCR', 'office', 'Okhla Phase 2', 28.5366, 77.2756),
  ('Delhi NCR', 'office', 'Okhla Phase 3', 28.5515, 77.2694),
  ('Delhi NCR', 'office', 'Saket District Centre', 28.5278, 77.2201),
  ('Delhi NCR', 'office', 'Sohna Road, Sector 48', 28.4105, 77.0395),
  ('Delhi NCR', 'office', 'Udyog Vihar', 28.4947, 77.0809),
  ('Delhi NCR', 'metro', 'AIIMS', 28.5669, 77.2078),
  ('Delhi NCR', 'metro', 'Adarsh Nagar', 28.7166, 77.1704),
  ('Delhi NCR', 'metro', 'Akshardham', 28.6178, 77.2795),
  ('Delhi NCR', 'metro', 'Alpha 1', 28.471, 77.5127),
  ('Delhi NCR', 'metro', 'Anand Vihar', 28.6467, 77.3157),
  ('Delhi NCR', 'metro', 'Arthala', 28.677, 77.3919),
  ('Delhi NCR', 'metro', 'Ashok Park Main', 28.6716, 77.1553),
  ('Delhi NCR', 'metro', 'Ashram', 28.5724, 77.2586),
  ('Delhi NCR', 'metro', 'Azadpur', 28.7064, 77.1812),
  ('Delhi NCR', 'metro', 'Badarpur Border', 28.4933, 77.303),
  ('Delhi NCR', 'metro', 'Badkal Mor', 28.4227, 77.3103),
  ('Delhi NCR', 'metro', 'Bahadurgarh City', 28.6908, 76.9355),
  ('Delhi NCR', 'metro', 'Barakhamba Road', 28.6298, 77.225),
  ('Delhi NCR', 'metro', 'Bata Chowk', 28.3859, 77.3134),
  ('Delhi NCR', 'metro', 'Belvedere Towers', 28.4917, 77.0881),
  ('Delhi NCR', 'metro', 'Bhajanpura', 28.7036, 77.2626),
  ('Delhi NCR', 'metro', 'Bhalaswa', 28.737, 77.1681),
  ('Delhi NCR', 'metro', 'Bhikaji Cama Place', 28.5703, 77.1879),
  ('Delhi NCR', 'metro', 'Botanical Garden', 28.5639, 77.3341),
  ('Delhi NCR', 'metro', 'Brigadier Hoshiyar Singh', 28.6975, 76.9192),
  ('Delhi NCR', 'metro', 'Burari', 28.7298, 77.1996),
  ('Delhi NCR', 'metro', 'Central Secretariat', 28.6159, 77.2123),
  ('Delhi NCR', 'metro', 'Chandni Chowk', 28.6584, 77.2303),
  ('Delhi NCR', 'metro', 'Chawri Bazar', 28.6493, 77.2265),
  ('Delhi NCR', 'metro', 'Chhatarpur', 28.5067, 77.175),
  ('Delhi NCR', 'metro', 'Chirag Delhi', 28.5411, 77.2303),
  ('Delhi NCR', 'metro', 'Civil Lines', 28.6768, 77.225),
  ('Delhi NCR', 'metro', 'Cyber City', 28.4981, 77.0893),
  ('Delhi NCR', 'metro', 'DLF Phase 1', 28.4714, 77.094),
  ('Delhi NCR', 'metro', 'DLF Phase 2', 28.4876, 77.093),
  ('Delhi NCR', 'metro', 'DLF Phase 3', 28.4936, 77.0937),
  ('Delhi NCR', 'metro', 'Dabri Mor - Janakpuri South', 28.6157, 77.0852),
  ('Delhi NCR', 'metro', 'Dashrath Puri', 28.6019, 77.0824),
  ('Delhi NCR', 'metro', 'Deepali Chowk', 28.6981, 77.1183),
  ('Delhi NCR', 'metro', 'Delhi Aerocity', 28.5488, 77.1208),
  ('Delhi NCR', 'metro', 'Delhi Cantonment', 28.6086, 77.1404),
  ('Delhi NCR', 'metro', 'Delhi Gate', 28.6392, 77.2408),
  ('Delhi NCR', 'metro', 'Delta 1', 28.4785, 77.5257),
  ('Delhi NCR', 'metro', 'Depot, Greater Noida', 28.489, 77.544),
  ('Delhi NCR', 'metro', 'Dhansa Bus Stand', 28.6119, 76.9785),
  ('Delhi NCR', 'metro', 'Dhaula Kuan', 28.5919, 77.1617),
  ('Delhi NCR', 'metro', 'Dilli Haat - INA', 28.5739, 77.2084),
  ('Delhi NCR', 'metro', 'Dilshad Garden', 28.6759, 77.3215),
  ('Delhi NCR', 'metro', 'Dr. Baba Saheb Ambedkar Hospital', 28.715, 77.1154),
  ('Delhi NCR', 'metro', 'Durgabai Deshmukh South Campus', 28.5894, 77.1694),
  ('Delhi NCR', 'metro', 'Dwarka Mor', 28.6193, 77.0333),
  ('Delhi NCR', 'metro', 'Dwarka Sector 10', 28.5811, 77.0575),
  ('Delhi NCR', 'metro', 'Dwarka Sector 11', 28.5864, 77.0494),
  ('Delhi NCR', 'metro', 'Dwarka Sector 12', 28.5922, 77.0407),
  ('Delhi NCR', 'metro', 'Dwarka Sector 13', 28.597, 77.0335),
  ('Delhi NCR', 'metro', 'Dwarka Sector 14', 28.6022, 77.026),
  ('Delhi NCR', 'metro', 'Dwarka Sector 21', 28.5519, 77.0586),
  ('Delhi NCR', 'metro', 'Dwarka Sector 8', 28.5656, 77.067),
  ('Delhi NCR', 'metro', 'Dwarka Sector 9', 28.5743, 77.0653),
  ('Delhi NCR', 'metro', 'Dwarka-Kakrola', 28.6154, 77.0226),
  ('Delhi NCR', 'metro', 'ESI - Basaidarapur', 28.6581, 77.1273),
  ('Delhi NCR', 'metro', 'East Azad Nagar', 28.6647, 77.2848),
  ('Delhi NCR', 'metro', 'Escorts Mujesar', 28.3701, 77.3149),
  ('Delhi NCR', 'metro', 'GNIDA Office', 28.4847, 77.5365),
  ('Delhi NCR', 'metro', 'GTB Nagar', 28.6981, 77.2064),
  ('Delhi NCR', 'metro', 'Ghevra', 28.6852, 76.9962),
  ('Delhi NCR', 'metro', 'Gokulpuri', 28.7025, 77.2861),
  ('Delhi NCR', 'metro', 'Golf Course', 28.5674, 77.3463),
  ('Delhi NCR', 'metro', 'Govind Puri', 28.5445, 77.2643),
  ('Delhi NCR', 'metro', 'Greater Kailash', 28.5419, 77.2385),
  ('Delhi NCR', 'metro', 'Green Park', 28.558, 77.2068),
  ('Delhi NCR', 'metro', 'Guru Dronacharya', 28.482, 77.1023),
  ('Delhi NCR', 'metro', 'Haiderpur Badli Mor', 28.7299, 77.1491),
  ('Delhi NCR', 'metro', 'Haiderpur Village', 28.7249, 77.1425),
  ('Delhi NCR', 'metro', 'Harkesh Nagar Okhla', 28.5429, 77.275),
  ('Delhi NCR', 'metro', 'Hauz Khas', 28.5438, 77.2058),
  ('Delhi NCR', 'metro', 'Hindon River', 28.6734, 77.4065),
  ('Delhi NCR', 'metro', 'IFFCO Chowk', 28.4723, 77.0724),
  ('Delhi NCR', 'metro', 'IGI Airport', 28.5565, 77.0867),
  ('Delhi NCR', 'metro', 'IICC - Dwarka Sector 25', 28.5508, 77.0453),
  ('Delhi NCR', 'metro', 'IIT Delhi', 28.547, 77.1946),
  ('Delhi NCR', 'metro', 'IP Extension', 28.6319, 77.3107),
  ('Delhi NCR', 'metro', 'ITO', 28.6282, 77.2411),
  ('Delhi NCR', 'metro', 'Inderlok', 28.6731, 77.1698),
  ('Delhi NCR', 'metro', 'Indraprastha', 28.6206, 77.2496),
  ('Delhi NCR', 'metro', 'Jaffrabad', 28.6827, 77.2748),
  ('Delhi NCR', 'metro', 'Jagatpur - Wazirabad', 28.7211, 77.224),
  ('Delhi NCR', 'metro', 'Jahangirpuri', 28.726, 77.1627),
  ('Delhi NCR', 'metro', 'Jama Masjid', 28.65, 77.2377),
  ('Delhi NCR', 'metro', 'Jamia Millia Islamia', 28.5631, 77.2863),
  ('Delhi NCR', 'metro', 'Janakpuri East', 28.633, 77.0868),
  ('Delhi NCR', 'metro', 'Janakpuri West', 28.6292, 77.0781),
  ('Delhi NCR', 'metro', 'Jangpura', 28.583, 77.2393),
  ('Delhi NCR', 'metro', 'Janpath', 28.624, 77.2193),
  ('Delhi NCR', 'metro', 'Jasola Apollo', 28.5382, 77.2833),
  ('Delhi NCR', 'metro', 'Jasola Vihar Shaheen Bagh', 28.5458, 77.2967),
  ('Delhi NCR', 'metro', 'Jawaharlal Nehru Stadium', 28.5882, 77.2338),
  ('Delhi NCR', 'metro', 'Jhandewalan', 28.6443, 77.1999),
  ('Delhi NCR', 'metro', 'Jharoda Majra', 28.725, 77.2137),
  ('Delhi NCR', 'metro', 'Jhilmil', 28.6757, 77.3124),
  ('Delhi NCR', 'metro', 'Johri Enclave', 28.7129, 77.2901),
  ('Delhi NCR', 'metro', 'Jor Bagh', 28.5865, 77.2125),
  ('Delhi NCR', 'metro', 'Kailash Colony', 28.5553, 77.242),
  ('Delhi NCR', 'metro', 'Kalindi Kunj', 28.5429, 77.3101),
  ('Delhi NCR', 'metro', 'Kalkaji Mandir', 28.5499, 77.258),
  ('Delhi NCR', 'metro', 'Kanhaiya Nagar', 28.6824, 77.1648),
  ('Delhi NCR', 'metro', 'Karkarduma', 28.6488, 77.3058),
  ('Delhi NCR', 'metro', 'Karkarduma Court', 28.6536, 77.2958),
  ('Delhi NCR', 'metro', 'Karol Bagh', 28.644, 77.1885),
  ('Delhi NCR', 'metro', 'Kashmere Gate', 28.6681, 77.2281),
  ('Delhi NCR', 'metro', 'Kaushambi', 28.6453, 77.3244),
  ('Delhi NCR', 'metro', 'Keshav Puram', 28.6889, 77.1617),
  ('Delhi NCR', 'metro', 'Khajuri Khas', 28.7053, 77.2545),
  ('Delhi NCR', 'metro', 'Khan Market', 28.6023, 77.2291),
  ('Delhi NCR', 'metro', 'Kirti Nagar', 28.6551, 77.151),
  ('Delhi NCR', 'metro', 'Knowledge Park II', 28.457, 77.5002),
  ('Delhi NCR', 'metro', 'Kohat Enclave', 28.698, 77.1405),
  ('Delhi NCR', 'metro', 'Krishna Nagar', 28.6578, 77.2901),
  ('Delhi NCR', 'metro', 'Krishna Park Extension', 28.6478, 77.0843),
  ('Delhi NCR', 'metro', 'Lajpat Nagar', 28.5701, 77.2374),
  ('Delhi NCR', 'metro', 'Lal Qila', 28.6575, 77.2367),
  ('Delhi NCR', 'metro', 'Laxmi Nagar', 28.6306, 77.2775),
  ('Delhi NCR', 'metro', 'Lok Kalyan Marg', 28.5974, 77.2111),
  ('Delhi NCR', 'metro', 'MG Road', 28.4796, 77.0799),
  ('Delhi NCR', 'metro', 'Madhuban Chowk', 28.7035, 77.1311),
  ('Delhi NCR', 'metro', 'Madipur', 28.6765, 77.1194),
  ('Delhi NCR', 'metro', 'Maharaja Surajmal Stadium', 28.6819, 77.074),
  ('Delhi NCR', 'metro', 'Mahashrishi Dayanand Park', 28.6857, 77.1605),
  ('Delhi NCR', 'metro', 'Majlis Park', 28.7244, 77.1818),
  ('Delhi NCR', 'metro', 'Malviya Nagar', 28.5291, 77.2048),
  ('Delhi NCR', 'metro', 'Mandi House', 28.6255, 77.2342),
  ('Delhi NCR', 'metro', 'Mansarovar Park', 28.6754, 77.3009),
  ('Delhi NCR', 'metro', 'Maujpur - Babarpur', 28.6921, 77.2797),
  ('Delhi NCR', 'metro', 'Mayapuri', 28.6372, 77.1297),
  ('Delhi NCR', 'metro', 'Mayur Vihar Extension', 28.5942, 77.2946),
  ('Delhi NCR', 'metro', 'Mayur Vihar-I', 28.6039, 77.2902),
  ('Delhi NCR', 'metro', 'Mewla Maharajpur', 28.4485, 77.3081),
  ('Delhi NCR', 'metro', 'Millennium City Centre Gurugram', 28.4593, 77.0727),
  ('Delhi NCR', 'metro', 'Model Town', 28.7027, 77.194),
  ('Delhi NCR', 'metro', 'Mohan Estate', 28.5196, 77.2946),
  ('Delhi NCR', 'metro', 'Mohan Nagar', 28.6785, 77.384),
  ('Delhi NCR', 'metro', 'Moolchand', 28.5644, 77.2343),
  ('Delhi NCR', 'metro', 'Moti Bagh', 28.5785, 77.1757),
  ('Delhi NCR', 'metro', 'Moti Nagar', 28.6579, 77.1424),
  ('Delhi NCR', 'metro', 'Moulsari Avenue', 28.5008, 77.0946),
  ('Delhi NCR', 'metro', 'Mundka', 28.6824, 77.0306),
  ('Delhi NCR', 'metro', 'Mundka Industrial Area', 28.6834, 77.0171),
  ('Delhi NCR', 'metro', 'Munirka', 28.5569, 77.175),
  ('Delhi NCR', 'metro', 'NHPC Chowk', 28.4577, 77.3074),
  ('Delhi NCR', 'metro', 'NSEZ', 28.5324, 77.3948),
  ('Delhi NCR', 'metro', 'Najafgarh', 28.6124, 76.9865),
  ('Delhi NCR', 'metro', 'Nanaksar - Sonia Vihar', 28.7087, 77.2425),
  ('Delhi NCR', 'metro', 'Nangli', 28.6173, 77.0104),
  ('Delhi NCR', 'metro', 'Nangloi', 28.6824, 77.0647),
  ('Delhi NCR', 'metro', 'Naraina Vihar', 28.6244, 77.1364),
  ('Delhi NCR', 'metro', 'Nawada', 28.6203, 77.0451),
  ('Delhi NCR', 'metro', 'Neelam Chowk Ajronda', 28.3977, 77.3124),
  ('Delhi NCR', 'metro', 'Nehru Enclave', 28.5461, 77.2515),
  ('Delhi NCR', 'metro', 'Nehru Place', 28.5514, 77.2517),
  ('Delhi NCR', 'metro', 'Netaji Subhash Place', 28.6954, 77.1534),
  ('Delhi NCR', 'metro', 'New Ashok Nagar', 28.5891, 77.3015),
  ('Delhi NCR', 'metro', 'New Delhi', 28.643, 77.2229),
  ('Delhi NCR', 'metro', 'Nirman Vihar', 28.6365, 77.2868),
  ('Delhi NCR', 'metro', 'Noida City Centre', 28.5747, 77.3562),
  ('Delhi NCR', 'metro', 'Noida Electronic City', 28.6283, 77.375),
  ('Delhi NCR', 'metro', 'Noida Sector 101', 28.556, 77.3849),
  ('Delhi NCR', 'metro', 'Noida Sector 137', 28.5108, 77.4036),
  ('Delhi NCR', 'metro', 'Noida Sector 142', 28.499, 77.4128),
  ('Delhi NCR', 'metro', 'Noida Sector 143', 28.4942, 77.4224),
  ('Delhi NCR', 'metro', 'Noida Sector 144', 28.4863, 77.4331),
  ('Delhi NCR', 'metro', 'Noida Sector 145', 28.479, 77.4424),
  ('Delhi NCR', 'metro', 'Noida Sector 146', 28.4688, 77.4552),
  ('Delhi NCR', 'metro', 'Noida Sector 147', 28.4594, 77.4661),
  ('Delhi NCR', 'metro', 'Noida Sector 148', 28.4481, 77.4766),
  ('Delhi NCR', 'metro', 'Noida Sector 15', 28.5849, 77.3116),
  ('Delhi NCR', 'metro', 'Noida Sector 16', 28.5781, 77.3178),
  ('Delhi NCR', 'metro', 'Noida Sector 18', 28.5708, 77.3261),
  ('Delhi NCR', 'metro', 'Noida Sector 34', 28.5802, 77.3635),
  ('Delhi NCR', 'metro', 'Noida Sector 51', 28.5857, 77.3752),
  ('Delhi NCR', 'metro', 'Noida Sector 52', 28.5868, 77.3728),
  ('Delhi NCR', 'metro', 'Noida Sector 59', 28.6065, 77.3727),
  ('Delhi NCR', 'metro', 'Noida Sector 61', 28.5976, 77.3723),
  ('Delhi NCR', 'metro', 'Noida Sector 62', 28.617, 77.3736),
  ('Delhi NCR', 'metro', 'Noida Sector 76', 28.5653, 77.3796),
  ('Delhi NCR', 'metro', 'Noida Sector 81', 28.5493, 77.3899),
  ('Delhi NCR', 'metro', 'Noida Sector 83', 28.5223, 77.3965),
  ('Delhi NCR', 'metro', 'North Pitampura - Prashant Vihar', 28.7131, 77.1387),
  ('Delhi NCR', 'metro', 'Okhla Bird Sanctuary', 28.5529, 77.3216),
  ('Delhi NCR', 'metro', 'Okhla NSIC', 28.5545, 77.2649),
  ('Delhi NCR', 'metro', 'Okhla Vihar', 28.5613, 77.2919),
  ('Delhi NCR', 'metro', 'Old Faridabad', 28.4109, 77.3114),
  ('Delhi NCR', 'metro', 'Palam', 28.5889, 77.0831),
  ('Delhi NCR', 'metro', 'Panchsheel Park', 28.5424, 77.2211),
  ('Delhi NCR', 'metro', 'Pandit Shree Ram Sharma', 28.6893, 76.9512),
  ('Delhi NCR', 'metro', 'Pari Chowk', 28.4631, 77.5081),
  ('Delhi NCR', 'metro', 'Paschim Vihar East', 28.6774, 77.1123),
  ('Delhi NCR', 'metro', 'Paschim Vihar West', 28.6786, 77.1022),
  ('Delhi NCR', 'metro', 'Patel Chowk', 28.6232, 77.2142),
  ('Delhi NCR', 'metro', 'Patel Nagar', 28.645, 77.1693),
  ('Delhi NCR', 'metro', 'Peeragarhi', 28.6798, 77.0927),
  ('Delhi NCR', 'metro', 'Pratap Nagar', 28.6667, 77.1989),
  ('Delhi NCR', 'metro', 'Preet Vihar', 28.6414, 77.2953),
  ('Delhi NCR', 'metro', 'Pul Bangash', 28.6664, 77.2074),
  ('Delhi NCR', 'metro', 'Punjabi Bagh', 28.673, 77.1461),
  ('Delhi NCR', 'metro', 'Punjabi Bagh West', 28.6728, 77.1392),
  ('Delhi NCR', 'metro', 'Qutab Minar', 28.513, 77.1864),
  ('Delhi NCR', 'metro', 'R. K. Puram', 28.5504, 77.1855),
  ('Delhi NCR', 'metro', 'Raj Bagh', 28.6772, 77.3466),
  ('Delhi NCR', 'metro', 'Raja Nahar Singh', 28.34, 77.3165),
  ('Delhi NCR', 'metro', 'Rajdhani Park', 28.6823, 77.0439),
  ('Delhi NCR', 'metro', 'Rajendra Nagar', 28.6776, 77.3581),
  ('Delhi NCR', 'metro', 'Rajendra Place', 28.6425, 77.1783),
  ('Delhi NCR', 'metro', 'Rajiv Chowk', 28.6327, 77.2194),
  ('Delhi NCR', 'metro', 'Rajouri Garden', 28.6502, 77.1235),
  ('Delhi NCR', 'metro', 'Ramakrishna Ashram Marg', 28.6392, 77.2086),
  ('Delhi NCR', 'metro', 'Ramesh Nagar', 28.6527, 77.1316),
  ('Delhi NCR', 'metro', 'Rithala', 28.7208, 77.1072),
  ('Delhi NCR', 'metro', 'Rohini', 28.7076, 77.126),
  ('Delhi NCR', 'metro', 'Rohini Sector 18, 19', 28.7384, 77.1399),
  ('Delhi NCR', 'metro', 'Sadar Bazar Cantonment', 28.5771, 77.1111),
  ('Delhi NCR', 'metro', 'Saket', 28.5212, 77.2022),
  ('Delhi NCR', 'metro', 'Samaypur Badli', 28.7446, 77.1383),
  ('Delhi NCR', 'metro', 'Sant Surdas (Sihi)', 28.3547, 77.3162),
  ('Delhi NCR', 'metro', 'Sarai', 28.4781, 77.3048),
  ('Delhi NCR', 'metro', 'Sarai Kale Khan - Nizamuddin', 28.5887, 77.2573),
  ('Delhi NCR', 'metro', 'Sarita Vihar', 28.5286, 77.2884),
  ('Delhi NCR', 'metro', 'Sarojini Nagar', 28.5758, 77.1981),
  ('Delhi NCR', 'metro', 'Satguru Ram Singh Marg', 28.662, 77.1577),
  ('Delhi NCR', 'metro', 'Sector 28, Faridabad', 28.4382, 77.3091),
  ('Delhi NCR', 'metro', 'Sector 42-43', 28.4574, 77.0969),
  ('Delhi NCR', 'metro', 'Sector 53-54', 28.4464, 77.1005),
  ('Delhi NCR', 'metro', 'Sector 54 Chowk', 28.433, 77.1049),
  ('Delhi NCR', 'metro', 'Sector 55-56', 28.4234, 77.1051),
  ('Delhi NCR', 'metro', 'Seelampur', 28.6698, 77.2668),
  ('Delhi NCR', 'metro', 'Seva Teerth', 28.6095, 77.2118),
  ('Delhi NCR', 'metro', 'Shadipur', 28.6516, 77.1582),
  ('Delhi NCR', 'metro', 'Shahdara', 28.6734, 77.2899),
  ('Delhi NCR', 'metro', 'Shaheed Nagar', 28.6767, 77.3339),
  ('Delhi NCR', 'metro', 'Shaheed Sthal', 28.6705, 77.4159),
  ('Delhi NCR', 'metro', 'Shakurpur', 28.6858, 77.1496),
  ('Delhi NCR', 'metro', 'Shalimar Bagh', 28.7021, 77.1652),
  ('Delhi NCR', 'metro', 'Shankar Vihar', 28.5609, 77.1403),
  ('Delhi NCR', 'metro', 'Shastri Nagar', 28.6701, 77.1819),
  ('Delhi NCR', 'metro', 'Shastri Park', 28.6684, 77.2505),
  ('Delhi NCR', 'metro', 'Shiv Vihar', 28.7214, 77.2895),
  ('Delhi NCR', 'metro', 'Shivaji Park', 28.675, 77.1305),
  ('Delhi NCR', 'metro', 'Shivaji Stadium', 28.6289, 77.2113),
  ('Delhi NCR', 'metro', 'Shree Ram Mandir Mayur Vihar', 28.6059, 77.2987),
  ('Delhi NCR', 'metro', 'Shyam Park', 28.6782, 77.3706),
  ('Delhi NCR', 'metro', 'Sikanderpur', 28.4813, 77.093),
  ('Delhi NCR', 'metro', 'Soorghat', 28.7102, 77.2274),
  ('Delhi NCR', 'metro', 'South Extension', 28.5686, 77.2206),
  ('Delhi NCR', 'metro', 'Subhash Nagar', 28.6405, 77.1052),
  ('Delhi NCR', 'metro', 'Sukhdev Vihar', 28.5597, 77.2749),
  ('Delhi NCR', 'metro', 'Sultanpur', 28.4991, 77.1614),
  ('Delhi NCR', 'metro', 'Supreme Court', 28.6235, 77.2425),
  ('Delhi NCR', 'metro', 'Tagore Garden', 28.6437, 77.1128),
  ('Delhi NCR', 'metro', 'Terminal 1-IGI Airport', 28.5648, 77.1227),
  ('Delhi NCR', 'metro', 'Tikri Border', 28.688, 76.9641),
  ('Delhi NCR', 'metro', 'Tikri Kalan', 28.6869, 76.9772),
  ('Delhi NCR', 'metro', 'Tilak Nagar', 28.6366, 77.0965),
  ('Delhi NCR', 'metro', 'Tis Hazari', 28.6672, 77.2166),
  ('Delhi NCR', 'metro', 'Trilokpuri - Sanjay Lake', 28.6135, 77.3089),
  ('Delhi NCR', 'metro', 'Tughlakabad', 28.5025, 77.2994),
  ('Delhi NCR', 'metro', 'Udyog Nagar', 28.6811, 77.0809),
  ('Delhi NCR', 'metro', 'Uttam Nagar East', 28.6249, 77.0653),
  ('Delhi NCR', 'metro', 'Uttam Nagar West', 28.6218, 77.0557),
  ('Delhi NCR', 'metro', 'Vaishali', 28.6497, 77.3394),
  ('Delhi NCR', 'metro', 'Vasant Vihar', 28.5578, 77.1611),
  ('Delhi NCR', 'metro', 'Vidhan Sabha', 28.6863, 77.2217),
  ('Delhi NCR', 'metro', 'Vinobapuri', 28.5659, 77.2493),
  ('Delhi NCR', 'metro', 'Vinod Nagar', 28.625, 77.3045),
  ('Delhi NCR', 'metro', 'Vinod Nagar East', 28.6201, 77.3054),
  ('Delhi NCR', 'metro', 'Vishwa Vidyalaya', 28.6951, 77.2147),
  ('Delhi NCR', 'metro', 'Welcome', 28.6722, 77.2773),
  ('Delhi NCR', 'metro', 'Yamuna Bank', 28.6233, 77.268),
  ('Delhi NCR', 'metro', 'Yamuna Vihar', 28.7024, 77.2773);


alter table public.localities alter column lat set not null, alter column lng set not null;

-- Where someone's distances start. Only for themselves: nobody else is told.
alter table public.preferences add column place_id smallint references public.places (id) on delete set null;
grant insert (place_id), update (place_id) on public.preferences to authenticated;

-- An optional pin for a flat, rounded to a grid of about 300 metres. Without one, the area stands in for it.
alter table public.room_listings
  add column lat numeric(7, 3),
  add column lng numeric(7, 3),
  add constraint pin_is_rounded check (
    (lat is null) = (lng is null) and (lat is null or (kind = 'have' and mod(lat, 0.003) = 0 and mod(lng, 0.003) = 0)));

alter type public.room_card
  add attribute lat numeric,
  add attribute lng numeric,
  add attribute distance numeric;

-- The quiz. Smoking, drinking, cleanliness, guests and budget are already in the profile, so it doesn't ask them again.
create table public.quiz_answers (
  id uuid primary key references public.profiles (id) on delete cascade,
  wake text not null check (wake in ('early', 'middle', 'late')),
  bed text not null check (bed in ('early', 'middle', 'late')),
  home_days text not null check (home_days in ('never', 'some', 'most')),
  noise text not null check (noise in ('quiet', 'some', 'lively')),
  music text not null check (music in ('headphones', 'low', 'loud')),
  cooking text not null check (cooking in ('together', 'sometimes', 'own')),
  weekends text not null check (weekends in ('home', 'mix', 'out')),
  pets text not null check (pets in ('have', 'fine', 'no')),
  bills text not null check (bills in ('equal', 'usage', 'own')),
  updated_at timestamptz not null default now()
);
create trigger touch before update on public.quiz_answers for each row execute function public.touch_updated_at();

alter table public.places enable row level security;
alter table public.quiz_answers enable row level security;
create policy "signed-in people read places" on public.places for select to authenticated using (true);
create policy "read own" on public.quiz_answers for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.quiz_answers for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.quiz_answers for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "remove own" on public.quiz_answers for delete to authenticated using (id = (select auth.uid()));
revoke all on public.places, public.quiz_answers from public, anon, authenticated;
grant select on public.places, public.quiz_answers to authenticated;
grant delete, insert (id, wake, bed, home_days, noise, music, cooking, weekends, pets, bills),
      update (id, wake, bed, home_days, noise, music, cooking, weekends, pets, bills)
  on public.quiz_answers to authenticated;

-- Pets only clash when one person has them and the other doesn't want any.
create function private.pets_fit(p_a text, p_b text) returns numeric
language sql immutable as $$
  select case when p_a <> p_b and 'fine' not in (p_a, p_b) then 0 else 1 end
$$;

-- Cleanliness and daily rhythm were a fifth of lifestyle each, and get exactly that weight on their own. So nobody's score
-- changes until two people have both taken the quiz. "quiz_share" is the quiz's percentage of the lifestyle part then.
alter table private.scoring
  drop constraint adds_up_to_100,
  add column cleanliness smallint not null default 0,
  add column schedule smallint not null default 0,
  add column quiz_share smallint not null default 50 check (quiz_share between 0 and 100),
  add constraint adds_up_to_100 check (
    lifestyle + cleanliness + schedule + budget + location + food + occupation = 100);
insert into private.scoring (version, lifestyle, cleanliness, schedule, budget, location, food, occupation, max_days_apart,
  swipes_a_day, super_a_day, skipped_return_days, messages_a_minute, rooms_a_person, room_requests_a_day, room_open_days)
select version + 1, 21, 7, 7, 25, 20, 15, 5, max_days_apart, swipes_a_day, super_a_day, skipped_return_days,
  messages_a_minute, rooms_a_person, room_requests_a_day, room_open_days
from private.scoring order by version desc limit 1;

-- As before, and now with cleanliness and daily rhythm as parts of their own, and the quiz.
drop function private.compare(uuid, uuid[]);
create function private.compare(p_me uuid, p_people uuid[]) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  cleanliness_score integer,
  schedule_score integer,
  has_quiz boolean,
  quiz jsonb,
  verified_kind text,
  verified_domain text
)
language sql stable security definer set search_path = '' as $$
  with scoring as (select * from private.scoring order by version desc limit 1),
  people as (
    select
      p, l, s, scoring,
      extract(year from age((now() at time zone 'Asia/Kolkata')::date, d.date_of_birth))::integer as years,
      case when q.id is null or my_quiz.id is null then habits.fit
        else habits.fit * (1 - scoring.quiz_share / 100.0) + home.fit * scoring.quiz_share / 100.0
      end as lifestyle_fit,
      private.closeness(l.cleanliness, my_life.cleanliness, '{spotless,tidy,relaxed}') as cleanliness_fit,
      case when q.id is null or my_quiz.id is null then private.closeness(l.sleep, my_life.sleep, '{early,flexible,late}')
        else (private.closeness(q.wake, my_quiz.wake, '{early,middle,late}') * 2
          + private.closeness(q.bed, my_quiz.bed, '{early,middle,late}') * 2
          + private.closeness(q.home_days, my_quiz.home_days, '{never,some,most}')) / 5
      end as schedule_fit,
      q.id is not null as has_quiz,
      -- Someone's answers are for people who gave their own.
      case when my_quiz.id is not null then to_jsonb(q) - '{id,updated_at}'::text[] end as quiz,
      private.budget_fit(s.budget_min, s.budget_max, my_search.budget_min, my_search.budget_max) as budget_fit,
      case
        when s.area_ids && my_search.area_ids then 1
        when exists (
          select 1 from public.localities a join public.localities b on b.city = a.city and b.zone = a.zone
          where a.id = any (s.area_ids) and b.id = any (my_search.area_ids)) then 0.7
        else 0.3
      end as location_fit,
      private.food_fit(l.food, my_life.food) as food_fit,
      case when p.occupation = me.occupation then 1 else 0.5 end as occupation_fit
    from public.profiles me
    join public.lifestyle my_life on my_life.id = me.id
    join public.preferences my_search on my_search.id = me.id
    join public.profiles p on p.id = any (p_people)
    join public.profile_private d on d.id = p.id
    join public.lifestyle l on l.id = p.id
    join public.preferences s on s.id = p.id
    cross join scoring
    left join public.quiz_answers my_quiz on my_quiz.id = me.id
    left join public.quiz_answers q on q.id = p.id
    cross join lateral (select (private.closeness(l.guests, my_life.guests, '{rarely,sometimes,often}')
      + private.closeness(l.smoking, my_life.smoking, '{no,outside,yes}')
      + private.closeness(l.drinking, my_life.drinking, '{no,sometimes,yes}')) / 3 as fit) habits
    cross join lateral (select (private.closeness(q.noise, my_quiz.noise, '{quiet,some,lively}')
      + private.closeness(q.music, my_quiz.music, '{headphones,low,loud}')
      + private.closeness(q.cooking, my_quiz.cooking, '{together,sometimes,own}')
      + private.closeness(q.weekends, my_quiz.weekends, '{home,mix,out}')
      + private.pets_fit(q.pets, my_quiz.pets)
      + case when q.bills = my_quiz.bills then 1 else 0.5 end) / 6 as fit) home
    where me.id = p_me
  )
  select
    (p).id, (p).first_name, years, (p).gender, (p).occupation, (p).college, (p).company, (p).job_title, (p).bio,
    (p).photo_path, (p).is_demo,
    (s).flat_status, (s).area_ids, (s).budget_min, (s).budget_max, (s).move_in,
    (l).sleep, (l).food, (l).smoking, (l).drinking, (l).cleanliness, (l).guests, (l).languages,
    -- Rounded twice, because thirds would turn 70.5 into 70.4999.
    round(round(lifestyle_fit * (scoring).lifestyle + cleanliness_fit * (scoring).cleanliness
      + schedule_fit * (scoring).schedule + budget_fit * (scoring).budget + location_fit * (scoring).location
      + food_fit * (scoring).food + occupation_fit * (scoring).occupation, 6))::integer,
    round(lifestyle_fit * 100)::integer, round(budget_fit * 100)::integer, round(location_fit * 100)::integer,
    round(food_fit * 100)::integer, round(occupation_fit * 100)::integer, round(cleanliness_fit * 100)::integer,
    round(schedule_fit * 100)::integer, has_quiz, quiz,
    v.kind, v.domain
  from people
  left join public.verifications v on v.user_id = (p).id
$$;

-- The four below only pass the new columns on.
drop function public.discover(integer);
create function public.discover(p_limit integer default 20) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  cleanliness_score integer,
  schedule_score integer,
  has_quiz boolean,
  quiz jsonb,
  verified_kind text,
  verified_domain text,
  sent_super boolean,
  super_note text
)
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as id),
  rules as (select skipped_return_days from private.scoring order by version desc limit 1),
  -- Nobody comes twice, except someone skipped a while ago who has changed their profile since.
  undecided as (
    select meet.id
    from me
    cross join rules
    cross join lateral private.can_meet(me.id) as meet (id)
    left join public.swipes mine on mine.swiper_id = me.id and mine.target_id = meet.id
    where mine.target_id is null or (
      mine.action = 'pass'
      and mine.created_at < now() - make_interval(days => rules.skipped_return_days)
      and mine.created_at < (
        select greatest(p.updated_at, l.updated_at, s.updated_at)
        from public.profiles p join public.lifestyle l on l.id = p.id join public.preferences s on s.id = p.id
        where p.id = meet.id))
  )
  select them.*, got.target_id is not null, got.note
  from me
  cross join lateral private.compare(me.id, array(select u.id from undecided u)) them
  left join public.filters f on f.id = me.id
  left join public.swipes got on got.swiper_id = them.id and got.target_id = me.id and got.action = 'super'
  where (f.occupation is null or them.occupation = f.occupation)
    and (f.flat is null or (them.flat_status = 'have') = (f.flat = 'have'))
    and (f.no_smoking is not true or them.smoking = 'no')
    and (f.no_drinking is not true or them.drinking = 'no')
    and (f.veg_only is not true or them.food in ('veg', 'jain', 'vegan'))
    and (f.nearby_only is not true or them.location_score >= 70)
    and (f.id is null or them.age between f.age_min and f.age_max)
  order by got.target_id is not null desc, them.score desc, them.id
  limit least(greatest(p_limit, 1), 50)
$$;

drop function public.matched_person(uuid);
create function public.matched_person(p_match uuid) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  cleanliness_score integer,
  schedule_score integer,
  has_quiz boolean,
  quiz jsonb,
  verified_kind text,
  verified_domain text
)
language sql stable security definer set search_path = '' as $$
  select * from private.compare(auth.uid(), array[private.other_in(p_match)])
$$;

drop function public.my_saved();
create function public.my_saved() returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  cleanliness_score integer,
  schedule_score integer,
  has_quiz boolean,
  quiz jsonb,
  verified_kind text,
  verified_domain text,
  my_action text,
  is_match boolean
)
language sql stable security definer set search_path = '' as $$
  with saved as (
    select f.person_id, f.created_at,
      exists (select 1 from private.open_matches m
        where m.user_a = least(f.owner_id, f.person_id) and m.user_b = greatest(f.owner_id, f.person_id)) as is_match
    from public.favorites f where f.owner_id = (select auth.uid())
  ),
  visible as (
    select * from saved
    where is_match or person_id in (select * from private.can_meet((select auth.uid())))
  )
  select them.*, mine.action, visible.is_match
  from visible
  join private.compare((select auth.uid()), array(select person_id from visible)) them on them.id = visible.person_id
  left join public.swipes mine on mine.swiper_id = (select auth.uid()) and mine.target_id = them.id
  order by visible.created_at desc, them.id
$$;

drop function public.room_person(uuid);
create function public.room_person(p_person uuid) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  cleanliness_score integer,
  schedule_score integer,
  has_quiz boolean,
  quiz jsonb,
  verified_kind text,
  verified_domain text
)
language sql stable security definer set search_path = '' as $$
  select * from private.compare((select auth.uid()),
    case when private.met_through_room((select auth.uid()), p_person) then array[p_person] else '{}' end)
$$;

-- As before, and now with the pin and the distance.
create or replace function private.show_rooms(p_me uuid, p_rooms uuid[]) returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  -- Where distances start: the viewer's college, office or station, or else the areas they chose.
  with start as (
    select p.lat, p.lng from public.preferences s join public.places p on p.id = s.place_id where s.id = p_me
    union all
    select a.lat, a.lng from public.preferences s join public.localities a on a.id = any (s.area_ids)
    where s.id = p_me and s.place_id is null
  )
  select r.id, r.kind, r.title, r.description, r.rent, r.deposit, r.area_ids, r.room_type, r.occupancy, r.open_to,
    r.move_in, r.created_at,
    array(select a.amenity from public.room_amenities a where a.room_id = r.id order by a.amenity),
    array(select i.path from public.room_images i where i.room_id = r.id order by i.position),
    owner.id, owner.first_name, owner.age, owner.photo_path, owner.verified_kind, owner.is_demo, owner.score,
    r.owner_id = p_me,
    exists (select 1 from private.open_matches m
      where m.user_a = least(p_me, r.owner_id) and m.user_b = greatest(p_me, r.owner_id)),
    exists (select 1 from public.saved_rooms s where s.user_id = p_me and s.room_id = r.id),
    -- The person who asked is not told about a no.
    (select 'sent' from public.room_requests q where q.room_id = r.id and q.sender_id = p_me),
    r.is_open,
    r.fresh_until < (now() at time zone 'Asia/Kolkata')::date,
    case when r.owner_id = p_me then (select count(*)::integer from public.room_requests q
      where q.room_id = r.id and q.answer is null and private.can_talk(p_me, q.sender_id)) else 0 end,
    r.lat, r.lng,
    (select round(min(private.km(spot.lat, spot.lng, start.lat, start.lng)), 1)
      from (select r.lat, r.lng where r.lat is not null
        union all select a.lat, a.lng from public.localities a where r.lat is null and a.id = any (r.area_ids)) spot
      cross join start)
  from public.room_listings r
  join private.compare(p_me, array(select owner_id from public.room_listings where id = any (p_rooms))) owner
    on owner.id = r.owner_id
  where r.id = any (p_rooms)
$$;

-- As before, and now with "near" as an order, and up to 200 at once for the map.
create or replace function public.find_rooms(
  p_kind text default null,
  p_max_rent integer default null,
  p_room_type text default null,
  p_nearby boolean default false,
  p_amenities text[] default '{}',
  p_sort text default 'best',
  p_limit integer default 24,
  p_offset integer default 0
) returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select shown.*
  from private.show_rooms((select auth.uid()), array(
    select r.id
    from private.open_rooms((select auth.uid())) open (id)
    join public.room_listings r on r.id = open.id
    where (p_kind is null or r.kind = p_kind)
      and (p_max_rent is null or r.rent <= p_max_rent)
      and (p_room_type is null or r.room_type = p_room_type)
      and (p_nearby is not true or exists (
        select 1 from public.preferences mine
        join public.localities a on a.id = any (mine.area_ids)
        join public.localities b on b.city = a.city and b.zone = a.zone
        where mine.id = (select auth.uid()) and b.id = any (r.area_ids)))
      and not exists (select 1 from unnest(p_amenities) wanted (amenity) where not exists (
        select 1 from public.room_amenities has where has.room_id = r.id and has.amenity = wanted.amenity))
  )) shown
  order by
    case when p_sort = 'cheap' then shown.rent end,
    case when p_sort = 'near' then shown.distance end,
    case when p_sort = 'best' then shown.score end desc,
    shown.created_at desc, shown.id
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;

-- As before, and now with a pin. Also answers 'far' when the pin is nowhere near the area.
drop function public.post_room(uuid, text, text, text, integer, integer, smallint[], text, smallint, text[], date, text[], text[]);
create function public.post_room(
  p_room uuid,
  p_kind text,
  p_title text,
  p_description text,
  p_rent integer,
  p_deposit integer,
  p_area_ids smallint[],
  p_room_type text,
  p_occupancy smallint,
  p_open_to text[],
  p_move_in date,
  p_amenities text[],
  p_photos text[],
  p_lat double precision default null,
  p_lng double precision default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  rules private.scoring;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  earlier public.room_listings;
  -- About 300 metres apart. The app already rounds before sending, so the exact place never leaves the device.
  pin_lat numeric := round(p_lat::numeric / 0.003) * 0.003;
  pin_lng numeric := round(p_lng::numeric / 0.003) * 0.003;
begin
  if not exists (select 1 from public.profiles where id = me and completed_at is not null)
     or exists (select 1 from public.suspensions where user_id = me) then
    raise exception 'This account can''t publish a room' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 4));
  select * into rules from private.scoring order by version desc limit 1;
  select * into earlier from public.room_listings where id = p_room;
  if found and (earlier.owner_id <> me or earlier.kind is distinct from p_kind) then
    raise exception 'Not your room' using errcode = '42501';
  end if;
  if earlier.id is null and (select count(*) from public.room_listings where owner_id = me) >= rules.rooms_a_person then
    return 'full';
  end if;
  if p_move_in is null or p_move_in > today + 366 or (earlier.id is null and p_move_in < today) then
    raise exception 'Not a possible date' using errcode = '23514';
  end if;
  if exists (select 1 from unnest(p_photos) photo where not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'room-photos' and o.name = photo and o.name like me::text || '/%')) then
    raise exception 'A photo is missing' using errcode = '23514';
  end if;

  if pin_lat is not null and not exists (select 1 from public.localities a
      where a.id = any (p_area_ids) and private.km(pin_lat, pin_lng, a.lat, a.lng) <= 10) then
    return 'far';
  end if;

  insert into public.room_listings (id, owner_id, kind, title, description, rent, deposit, city, area_ids, room_type,
    occupancy, open_to, move_in, fresh_until, lat, lng)
  select p_room, me, p_kind, btrim(p_title), nullif(btrim(p_description), ''), p_rent, p_deposit, s.city, p_area_ids,
    p_room_type, p_occupancy, p_open_to, p_move_in, today + rules.room_open_days,
    pin_lat, pin_lng
  from public.preferences s where s.id = me
  on conflict (id) do update set title = excluded.title, description = excluded.description, rent = excluded.rent,
    deposit = excluded.deposit, city = excluded.city, area_ids = excluded.area_ids, room_type = excluded.room_type,
    occupancy = excluded.occupancy, open_to = excluded.open_to, move_in = excluded.move_in,
    fresh_until = excluded.fresh_until, lat = excluded.lat, lng = excluded.lng, updated_at = now();

  delete from public.room_amenities where room_id = p_room;
  insert into public.room_amenities (room_id, amenity) select distinct p_room, unnest(p_amenities);
  delete from public.room_images where room_id = p_room;
  insert into public.room_images (room_id, position, path)
  select p_room, place, photo from unnest(p_photos) with ordinality as given (photo, place);
  return 'saved';
end $$;

revoke all on function private.km(numeric, numeric, numeric, numeric), private.pets_fit(text, text),
  private.compare(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.discover(integer), public.matched_person(uuid), public.my_saved(), public.room_person(uuid),
  public.post_room(uuid, text, text, text, integer, integer, smallint[], text, smallint, text[], date, text[], text[], double precision, double precision) from public, anon;
grant execute on function public.discover(integer), public.matched_person(uuid), public.my_saved(), public.room_person(uuid),
  public.post_room(uuid, text, text, text, integer, integer, smallint[], text, smallint, text[], date, text[], text[], double precision, double precision) to authenticated;

-- To undo (deletes every quiz answer and pin):
--   Drop discover, matched_person, my_saved, room_person, post_room and private.compare, then run them, find_rooms and
--   private.show_rooms from the two migrations before this one again, with their grants.
--   delete from private.scoring where version = (select max(version) from private.scoring);
--   alter table private.scoring drop constraint adds_up_to_100, drop column cleanliness, drop column schedule,
--     drop column quiz_share, add constraint adds_up_to_100 check (lifestyle + budget + location + food + occupation = 100);
--   alter type public.room_card drop attribute lat, drop attribute lng, drop attribute distance;
--   alter table public.room_listings drop column lat, drop column lng;
--   alter table public.preferences drop column place_id;
--   drop table public.quiz_answers, public.places;
--   alter table public.localities drop column lat, drop column lng;
--   drop function private.pets_fit(text, text), private.km(numeric, numeric, numeric, numeric);
