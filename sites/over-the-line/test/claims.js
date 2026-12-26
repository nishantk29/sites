// Real sounding claims with answers worked out by hand: counted again from the raw CSV files with a separate script that uses none of
// this site's code, or read from the published records (Wikipedia, as of 24 May 2026). Each is [claim, verdict, words the answer must hold].
export const SETTLED = [
  // Christmas, points and other sayings
  ['The team top at Christmas always wins the league', 'no', '18 of 34'], ['Teams bottom at Christmas go down', 'yes', '30 of 34'], ['Arsenal always bottle it when top at Christmas', 'no', '5 times'],
  ['40 points keeps you up', 'yes', '28 of 31'], ['you need 90 points to win the league', 'no', '11 of the 31'], ['Home advantage is a myth', 'no', '46 of every 100'], ['2-0 is the most dangerous lead', 'no', '92 of every 100'],
  ['The team that scores first usually wins', 'yes', '68 of every 100'], ['Promoted teams always go straight back down', 'no', '46 of the 98'], ['Defence wins titles', 'depends', '16 of 34'], ['There are more goals than ever', 'no', '2023/24'], ['The big six always finish in the top six', 'no', '6 of the last 17'],
  // titles
  ['Spurs have never won the league', 'no', '1950/51 and 1960/61'], ['Spurs have never won the Premier League', 'yes', 'never'], ['Man United have won the most Premier League titles', 'yes', '13'], ['Liverpool have won more titles than Man United', 'no', '20 to 20'], ['Leicester won the league in 2016', 'yes', '2015/16'],
  ['Man City won four titles in a row', 'yes', '2020/21 to 2023/24'], ['Arsenal have not won the league since 2004', 'no', '2025/26'], ['Villa have never won the league', 'no', '1980/81'], ['Everton have won the league 9 times', 'depends', '9 times'], ['Ferguson won 13 Premier League titles', 'yes', '2012/13'], ['Klopp won the league with Liverpool', 'yes', '2019/20'],
  ['Newcastle blew a 12 point lead', 'yes', '20 January in 1995/96'], ['Forest have won the league', 'yes', '1977/78'],
  // up, down, runs and records
  ['Everton have never been relegated', 'yes', 'never'], ['Norwich have been relegated more than anyone', 'yes', '6 times'], ['Burnley have been relegated 5 times', 'yes', '5 times'], ['Arsenal went a whole season unbeaten', 'yes', '26 wins, 12 draws'], ['Arsenal went 49 games unbeaten', 'yes', '49'], ['Chelsea were unbeaten at home for 86 games', 'yes', '86'],
  ['Man City got 100 points in 2017/18', 'yes', '100'], ['Derby had the lowest points total ever', 'yes', '11'], ["Liverpool got 97 points and didn't win the league", 'yes', '97'], ['Chelsea had the best ever defence in 2004/05', 'yes', '15'], ['Sheffield United conceded more than 100 goals in 2023/24', 'yes', '104'], ['Man United finished 8th in 2023/24', 'yes', '8th'], ['Chelsea have never finished bottom', 'yes', 'none'],
  // one club against another
  ['Man City beat Man United 6-1', 'yes', '2011/12'], ['Liverpool beat Man United 7-0', 'yes', '2022/23'], ['Arsenal beat Man United 8-2', 'no', 'No league match'], ['Arsenal finished above Spurs every year', 'no', '26 of the 34'],
  // players
  ['Shearer is the all time top scorer', 'yes', '260'], ['Kane has scored more goals than Rooney', 'yes', '213'], ['Salah has won the golden boot four times', 'yes', '4 times'], ['Kane never won the golden boot', 'no', '3 times'], ['Haaland scored 36 goals in a season', 'yes', '2022/23'], ['Gerrard has more goals than Lampard', 'no', '177'],
  ['Kane scored 25 goals in 2015/16', 'yes', '25'], ['Bukayo Saka scored 20 goals in 2025/26', 'no', '7'], ['Vardy is a one season wonder', 'no', ''], ['Salah stays on the right wing', 'yes', 'right third'], ['Man Utd got more penalties than Liverpool in 2019/20', 'yes', '10'], ['Fergie time was real', 'yes', '54'], ['Haaland has 100 Premier League goals', 'yes', ''],
  // Christmas tables
  ['Leicester were bottom at Christmas', 'yes', '2014/15'], ['Arsenal were top at Christmas', 'yes', ''],
];
// True on the day they were checked, with results through 21 December 2026. After that the test only asks for a real answer.
export const CHECKED_THROUGH = '2026-12-21';
export const LIVE = [
  ['Man United will win the league', 'no', 'fewer than 1 time in 1,000'], ['Arsenal will win the league', 'yes', '82 times'], ['Arsenal wont win the league', 'no', '82'], ['Man United are bottom of the league', 'yes', '20th with 11 points'], ['Arsenal are top of the league', 'yes', '37'], ['Leeds are 5th', 'yes', '27'],
  ['Arsenal have the best defence in the league', 'no', '11 goals conceded'], ['Man City have scored more goals than Arsenal this season', 'yes', '32'], ['Liverpool have a better defence than Arsenal', 'no', '16'], ['Fulham have the best home record this season', 'no', '20th with 5'], ['Arsenal have kept the most clean sheets this season', 'no', '10 clean sheets'],
  ['Man United always beat Arsenal', 'no', 'won 27 of 69'], ['Spurs never win at Chelsea', 'no', 'won 2 of 35'], ["Aston Villa haven't beaten Man City since 2010", 'no', 'won 7 of 27'], ['Burnley have never won at Old Trafford', 'no', 'won 1 of 10'], ['Haaland is a flat track bully', 'no', '30 of'], ['Bruno Fernandes is a penalty merchant', 'yes', '29 of'],
  ['Salah always scores against Man United', 'no', '13 league goals'], ['Man United get the most penalties', 'no', '96'], ['Man United score the most late goals', 'no', '285'], ['Chelsea get the most red cards', 'no', '54'], ['Haaland has the most hat tricks', 'no', '12'], ['Haaland will win the Golden Boot', 'yes', ''], ['Haaland is better than Kane', 'depends', ''], ['Pochettino has made Man United better', 'depends', '5 matches'],
  ['Saka is the best right wing', 'depends', '3rd of 18 right wingers'], ['Haaland is the best striker', 'yes', '1st of 24 strikers'], ['Van Dijk is the best centre back', 'no', '6th of 57 centre backs'], ['Timber is the best right back', 'no', '9th of 26 right backs'], ['Raya is the best goalkeeper', 'depends', '3rd of 21 goalkeepers'], ['Saka plays on the right wing', 'yes', 'right winger'],
];
// Outside the data. The honest answer is to say so.
export const UNKNOWN = ['Arsenal will sign Mbappe', 'Liverpool won the Champions League in 2005', 'Messi is better than Ronaldo', 'The Knicks will win the NBA title', 'Chelsea will win the FA Cup', 'England will win the World Cup', 'Liverpool will win the title next season', "Ian Wright is Arsenal's top scorer", 'Man United fans are plastic', 'asdf qwer', 'Arsenal have the most possession', 'Shearer scored more penalties than anyone', 'Slot will be sacked'];
