import { normalizeForSearch } from "../search/normalize";

/**
 * KANON SİNYALİ (gizli ağırlık)
 * Yayımlanmış "en iyi film" listelerinde yer alan filmler ve ödüllü/anılan yönetmenler oyunda daha sık çıksın,
 * oyuncu tanıdık bir şeyle karşılaşsın diye kullanılır. Liste METNİ ekranda gösterilmez; yalnızca
 * "bu film kaç listede var" sayısı (`Movie.canonLists`) ve "bu yönetmen kanonda mı" bilgisi üretilir.
 * Eşleştirme: normalize başlık + yıl (±1) ya da normalize yönetmen + tam yıl (BBC21). Ham liste yalnızca başlık/yıl/yönetmen (olgusal) içerir.
 *
 * Kaynaklar (okunma tarihi 2026-11-30, bkz. docs/roadmap/FAME_AND_DIFFICULTY_PLAN.md §12):
 *  NYT1000  The New York Times Guide to the Best 1,000 Movies Ever Made (2. baskı, 2004); burada yalnızca 1970 ve sonrası
 *  NYT21    The New York Times, "The 100 Best Movies of the 21st Century" (Haziran 2025), ilk 50 + metinde adı geçenler
 *  BBC21    BBC Culture, "The 21st Century's 100 greatest films" (Ağustos 2016), yönetmen+yıl anahtarıyla
 *  BBC100   BBC Culture, "The 100 greatest foreign-language films" (2018), yalnızca 1970 ve sonrası
 *  WOMEN    BBC Culture, "The 100 greatest films directed by women" (2019), yalnızca 1970 ve sonrası
 *  NYFCC    New York Film Critics Circle En İyi Yönetmen ödülü sahipleri
 */

type ListKey = "NYT1000" | "NYT21" | "BBC21" | "BBC100" | "WOMEN";

const parse = (raw: string): Array<[string, number]> =>
  raw
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.lastIndexOf("|");
      return [l.slice(0, i), Number(l.slice(i + 1))] as [string, number];
    });

const NYT1000 = `
About Schmidt|2002
Absence of Malice|1981
Adaptation|2002
Affliction|1997
Aguirre, the Wrath of God|1972
A.I. Artificial Intelligence|2001
Airplane!|1980
Aladdin|1992
Aliens|1986
All About My Mother|1999
All the President's Men|1976
Amadeus|1984
Amarcord|1973
Amelie|2001
American Graffiti|1973
Amores Perros|2000
Annie Hall|1977
Apocalypse Now|1979
Apollo 13|1995
Atlantic City|1980
Au Revoir les Enfants|1987
Babette's Feast|1987
Badlands|1973
Back to the Future|1985
Barry Lyndon|1975
Barton Fink|1991
Beauty and the Beast|1991
Beetlejuice|1988
Before Night Falls|2000
Being John Malkovich|1999
Being There|1979
Beverly Hills Cop|1984
The Big Chill|1983
Blazing Saddles|1974
Bloody Sunday|2002
Blue Velvet|1986
Body Heat|1981
Boogie Nights|1997
Born on the Fourth of July|1989
Boys Don't Cry|1999
Boyz n the Hood|1991
Brazil|1985
The Breakfast Club|1985
Breaking Away|1979
Breaking the Waves|1996
Broadcast News|1987
Bull Durham|1988
Cabaret|1972
Catch-22|1970
Chariots of Fire|1981
Chicago|2002
Chicken Run|2000
Chinatown|1974
Chocolat|1988
The Cider House Rules|1999
A Clockwork Orange|1971
Close Encounters of the Third Kind|1977
Close-Up|1990
Clueless|1995
The Color of Money|1986
Coming Home|1978
The Conformist|1970
The Conversation|1974
Crumb|1994
The Crying Game|1992
Dangerous Liaisons|1988
Dawn of the Dead|1978
Day for Night|1973
The Day of the Jackal|1973
Days of Heaven|1978
Dead Calm|1989
Dead Man Walking|1995
Dead Ringers|1988
Death in Venice|1971
The Deer Hunter|1978
Deliverance|1972
Desperately Seeking Susan|1985
Die Hard|1988
Diner|1982
Dirty Harry|1971
The Discreet Charm of the Bourgeoisie|1972
Do the Right Thing|1989
Donnie Brasco|1997
Down by Law|1986
Driving Miss Daisy|1989
Eat Drink Man Woman|1994
The Elephant Man|1980
Empire of the Sun|1987
The English Patient|1996
E.T. the Extra-Terrestrial|1982
Europa Europa|1990
The Exorcist|1973
Fanny and Alexander|1982
Farewell My Concubine|1993
Far from Heaven|2002
Fargo|1996
Fatal Attraction|1987
Nikita|1990
The Fisher King|1991
Fitzcarraldo|1982
Five Easy Pieces|1970
The French Connection|1971
Full Metal Jacket|1987
The Full Monty|1997
Gallipoli|1981
Gandhi|1982
Gangs of New York|2002
Get Carter|1971
Ghost World|2001
The Gleaners and I|2000
The Godfather|1972
The Godfather Part II|1974
GoodFellas|1990
Gosford Park|2001
The Grifters|1990
Groundhog Day|1993
Hannah and Her Sisters|1986
Happiness|1998
Heathers|1989
Henry V|1989
Hoop Dreams|1994
The Hours|2002
House of Games|1987
Howards End|1992
Husbands and Wives|1992
In the Bedroom|2001
The Insider|1999
Jaws|1975
Jean de Florette|1986
Jerry Maguire|1996
Kagemusha|1980
The Killing Fields|1984
The King of Comedy|1982
Klute|1971
Kramer vs. Kramer|1979
L.A. Confidential|1997
The Last Emperor|1987
The Last Picture Show|1971
Last Tango in Paris|1972
The Last Temptation of Christ|1988
The Last Waltz|1978
A League of Their Own|1992
Leaving Las Vegas|1995
Like Water for Chocolate|1991
Little Big Man|1970
Little Women|1994
Local Hero|1983
Lone Star|1996
The Long Goodbye|1973
Mad Max|1979
Malcolm X|1992
The Man Who Wasn't There|2001
Manhattan|1979
The Marriage of Maria Braun|1979
M*A*S*H|1970
McCabe & Mrs. Miller|1971
Mean Streets|1973
Missing|1982
Monsters, Inc.|2001
Moonstruck|1987
Much Ado About Nothing|1993
Mulholland Drive|2001
My Beautiful Laundrette|1985
My Left Foot|1989
My Own Private Idaho|1991
Nashville|1975
Animal House|1978
Network|1976
A Nightmare on Elm Street|1984
One Flew Over the Cuckoo's Nest|1975
Ordinary People|1980
The Outlaw Josey Wales|1976
A Passage to India|1984
Patton|1970
Platoon|1986
The Pianist|2002
The Piano|1993
The Player|1992
Poltergeist|1982
Pulp Fiction|1994
The Purple Rose of Cairo|1985
Raging Bull|1980
Raiders of the Lost Ark|1981
Rain Man|1988
Raising Arizona|1987
Ran|1985
Reds|1981
The Remains of the Day|1993
Repo Man|1984
Reservoir Dogs|1992
The Right Stuff|1983
Risky Business|1983
Mad Max 2|1981
RoboCop|1987
A Room with a View|1986
Rushmore|1998
Saturday Night Fever|1977
Saving Private Ryan|1998
Say Anything...|1989
Schindler's List|1993
Secrets & Lies|1996
Sense and Sensibility|1995
Serpico|1973
sex, lies, and videotape|1989
Shaft|1971
Shakespeare in Love|1998
The Shining|1980
Shoah|1985
Shrek|2001
Sid and Nancy|1986
The Silence of the Lambs|1991
Silkwood|1983
Sleeper|1973
Spirited Away|2001
Star Trek II: The Wrath of Khan|1982
Star Wars|1977
Starman|1984
Stop Making Sense|1984
The Straight Story|1999
Stranger Than Paradise|1984
Straw Dogs|1971
The Sweet Hereafter|1997
Talk to Her|2002
Tampopo|1985
Taste of Cherry|1997
Taxi Driver|1976
Terms of Endearment|1983
Thelma & Louise|1991
The Thin Blue Line|1988
The Thin Red Line|1998
This Is Spinal Tap|1984
Three Days of the Condor|1975
The Tin Drum|1979
To Live|1994
Tootsie|1982
Total Recall|1990
Toy Story|1995
Traffic|2000
Trainspotting|1996
Unforgiven|1992
The Unbearable Lightness of Being|1988
The Usual Suspects|1995
The Verdict|1982
Videodrome|1983
Waking Life|2001
Walkabout|1971
The War of the Roses|1989
The Warriors|1979
The Way We Were|1973
Welcome to the Dollhouse|1995
What's Eating Gilbert Grape|1993
When Harry Met Sally...|1989
Who Framed Roger Rabbit|1988
Wings of Desire|1987
Women on the Verge of a Nervous Breakdown|1988
Working Girl|1988
The Year of Living Dangerously|1982
Yi Yi|2000
You Can Count on Me|2000
Young Frankenstein|1974
Y Tu Mama Tambien|2001
Heimat|1984
`;

const NYT21 = `
Parasite|2019
Mulholland Drive|2001
There Will Be Blood|2007
In the Mood for Love|2000
Moonlight|2016
No Country for Old Men|2007
Eternal Sunshine of the Spotless Mind|2004
Get Out|2017
Spirited Away|2001
The Social Network|2010
Mad Max: Fury Road|2015
The Zone of Interest|2023
Children of Men|2006
Inglourious Basterds|2009
City of God|2002
Crouching Tiger, Hidden Dragon|2000
Brokeback Mountain|2005
Y Tu Mama Tambien|2001
Zodiac|2007
The Wolf of Wall Street|2013
The Royal Tenenbaums|2001
The Grand Budapest Hotel|2014
Boyhood|2014
Her|2013
Phantom Thread|2017
Anatomy of a Fall|2023
Adaptation|2002
The Dark Knight|2008
Arrival|2016
Lost in Translation|2003
The Departed|2006
Bridesmaids|2011
A Separation|2011
WALL-E|2008
A Prophet|2009
A Serious Man|2009
Call Me by Your Name|2017
Portrait of a Lady on Fire|2019
Lady Bird|2017
Yi Yi|2000
Amelie|2001
The Master|2012
Oldboy|2003
Once Upon a Time in Hollywood|2019
Moneyball|2011
Roma|2018
Almost Famous|2000
The Lives of Others|2006
Before Sunset|2004
Up|2009
12 Years a Slave|2013
Oppenheimer|2023
Spotlight|2015
The Hurt Locker|2008
Everything Everywhere All at Once|2022
Gladiator|2000
Ratatouille|2007
Memento|2000
The Act of Killing|2012
Grizzly Man|2005
`;

/** BBC 21. yüzyılın en iyi 100 filmi: "Yönetmen|yıl" (ödülsüz, başlık dilden bağımsız eşleşsin diye) */
const BBC21_DIRECTOR_YEAR = `
David Lynch|2001
Wong Kar-wai|2000
Paul Thomas Anderson|2007
Hayao Miyazaki|2001
Richard Linklater|2014
Michel Gondry|2004
Terrence Malick|2011
Edward Yang|2000
Asghar Farhadi|2011
Joel Coen|2007
Joel Coen|2013
David Fincher|2007
Alfonso Cuaron|2006
Joshua Oppenheimer|2012
Cristian Mungiu|2007
Leos Carax|2012
Guillermo del Toro|2006
Michael Haneke|2009
George Miller|2015
Charlie Kaufman|2008
Wes Anderson|2014
Sofia Coppola|2003
Michael Haneke|2005
Paul Thomas Anderson|2012
Christopher Nolan|2000
Spike Lee|2002
David Fincher|2010
Pedro Almodovar|2002
Andrew Stanton|2008
Park Chan-wook|2003
Kenneth Lonergan|2011
Florian Henckel von Donnersmarck|2006
Christopher Nolan|2008
Laszlo Nemes|2015
Ang Lee|2000
Fernando Meirelles|2002
Terrence Malick|2005
Ang Lee|2005
Pete Docter|2015
Michael Haneke|2012
Lars von Trier|2011
Steve McQueen|2013
Abbas Kiarostami|2010
Christopher Nolan|2010
Baz Luhrmann|2001
Nuri Bilge Ceylan|2011
Kathryn Bigelow|2012
David Cronenberg|2005
Jonathan Glazer|2013
Quentin Tarantino|2009
Paolo Sorrentino|2013
Andrea Arnold|2009
Kathryn Bigelow|2008
Wes Anderson|2001
Todd Haynes|2015
Sarah Polley|2012
Jim Jarmusch|2013
Richard Linklater|2004
Paul Thomas Anderson|2014
Lars von Trier|2003
Julian Schnabel|2007
Martin Scorsese|2013
Cameron Crowe|2000
Steve McQueen|2011
Joel Coen|2009
Steven Spielberg|2001
Spike Jonze|2013
Jacques Audiard|2009
Todd Haynes|2002
Jean-Pierre Jeunet|2001
Tom McCarthy|2015
Lucrecia Martel|2008
Roman Polanski|2002
Andrew Dominik|2007
Brad Bird|2007
Wes Anderson|2012
Andrew Stanton|2003
Claire Denis|2009
Agnes Varda|2000
Olivier Assayas|2010
Darren Aronofsky|2000
Maren Ade|2016
`;

const BBC100 = `
Aguirre, the Wrath of God|1972
A Separation|2011
Pan's Labyrinth|2006
Yi Yi|2000
Cinema Paradiso|1988
Fanny and Alexander|1982
Oldboy|2003
The Lives of Others|2006
All About My Mother|1999
Wings of Desire|1987
Spirited Away|2001
Close-Up|1990
To Live|1994
City of God|2002
Beau Travail|1999
4 Months, 3 Weeks and 2 Days|2007
Stalker|1979
Eat Drink Man Woman|1994
Chungking Express|1994
Solaris|1972
Come and See|1985
Three Colours: Blue|1993
Amour|2012
Happy Together|1997
Y Tu Mama Tambien|2001
Crouching Tiger, Hidden Dragon|2000
Ran|1985
Amelie|2001
Shoah|1985
Taste of Cherry|1997
Raise the Red Lantern|1991
In the Mood for Love|2000
Farewell My Concubine|1993
`;

const WOMEN = `
The Kids Are All Right|2010
Somewhere|2010
Fast Times at Ridgemont High|1982
Wadjda|2012
Sleepless in Seattle|1993
Big|1988
Chocolat|1988
Whale Rider|2002
Marie Antoinette|2006
Strange Days|1995
A League of Their Own|1992
The Babadook|2014
13th|2016
Monster|2003
Bright Star|2009
American Honey|2016
The Virgin Suicides|1999
Capernaum|2018
Boys Don't Cry|1999
Portrait of a Lady on Fire|2019
The Matrix|1999
You Were Never Really Here|2017
Selma|2014
Stories We Tell|2012
Lady Bird|2017
We Need to Talk About Kevin|2011
Winter's Bone|2010
Clueless|1995
Orlando|1992
American Psycho|2000
Point Break|1991
Zero Dark Thirty|2012
Fish Tank|2009
Toni Erdmann|2016
The Hurt Locker|2008
Lost in Translation|2003
Raw|2016
Girlhood|2014
Leave No Trace|2018
The Rider|2017
The Piano|1993
Wendy and Lucy|2008
Monsoon Wedding|2001
Desperately Seeking Susan|1985
Red Road|2006
White Material|2009
`;

/** Kanonda anılan yönetmenler (NYFCC En İyi Yönetmen + yukarıdaki listelerin yönetmenleri). */
const CANON_DIRECTORS_RAW = `
Ingmar Bergman;Robert Altman;Woody Allen;Terrence Malick;Jonathan Demme;Sidney Lumet;Sydney Pollack;John Huston;David Lean;
Martin Scorsese;Jane Campion;Quentin Tarantino;Ang Lee;Lars von Trier;Curtis Hanson;Mike Leigh;Steven Soderbergh;Todd Haynes;
Sofia Coppola;Clint Eastwood;Joel Coen;Ethan Coen;Kathryn Bigelow;David Fincher;Michel Hazanavicius;Steve McQueen;
Richard Linklater;Barry Jenkins;Sean Baker;Alfonso Cuaron;Josh Safdie;Benny Safdie;Chloe Zhao;Christopher Nolan;Jafar Panahi;
Stanley Kubrick;Francois Truffaut;Federico Fellini;Mike Nichols;Alan J. Pakula;James L. Brooks;Paul Mazursky;Fred Zinnemann;
Paul Thomas Anderson;Wes Anderson;Bong Joon Ho;David Lynch;Wong Kar-wai;Hayao Miyazaki;Michel Gondry;Spike Jonze;Denis Villeneuve;
Greta Gerwig;Jordan Peele;George Miller;Jonathan Glazer;Park Chan-wook;Guillermo del Toro;Pedro Almodovar;Michael Haneke;
Charlie Kaufman;Steven Spielberg;Brad Bird;Pete Docter;Andrew Stanton;Cameron Crowe;Asghar Farhadi;Paolo Sorrentino;
Darren Aronofsky;Roman Polanski;Spike Lee;Jim Jarmusch;David Cronenberg;Tom McCarthy;Fernando Meirelles;Jacques Audiard;
Jean-Pierre Jeunet;Kenneth Lonergan;Andrea Arnold;Lynne Ramsay;Claire Denis;Agnes Varda;Celine Sciamma;Justine Triet;Maren Ade;
Luca Guadagnino;Bennett Miller;Paul Feig;Florian Henckel von Donnersmarck;Cristian Mungiu;Nuri Bilge Ceylan;Francis Ford Coppola;
Brian De Palma;Ridley Scott;James Cameron;Peter Jackson;Tim Burton;Oliver Stone;Sam Mendes;Alejandro G. Inarritu;Ryan Coogler;
`;

const norm = (s: string): string =>
  normalizeForSearch(s)
    .replace(/^the /, "")
    .replace(/\s+/g, " ")
    .trim();

const titleIndex = new Map<string, Array<{ year: number; list: ListKey }>>();
function addTitles(list: ListKey, raw: string) {
  for (const [title, year] of parse(raw)) {
    const key = norm(title);
    if (!key) continue;
    const bucket = titleIndex.get(key) ?? [];
    bucket.push({ year, list });
    titleIndex.set(key, bucket);
  }
}
addTitles("NYT1000", NYT1000);
addTitles("NYT21", NYT21);
addTitles("BBC100", BBC100);
addTitles("WOMEN", WOMEN);

const directorYear = new Map<string, number[]>();
for (const [name, year] of parse(BBC21_DIRECTOR_YEAR)) {
  const key = norm(name);
  directorYear.set(key, [...(directorYear.get(key) ?? []), year]);
}

const canonDirectors = new Set(
  CANON_DIRECTORS_RAW.split(/[;\n]/)
    .map((s) => norm(s))
    .filter(Boolean)
);
Array.from(directorYear.keys()).forEach((key) => canonDirectors.add(key));

export function isCanonDirector(name: string): boolean {
  return canonDirectors.has(norm(name));
}

/** Filmin kaç farklı kanon listesinde yer aldığı (0-5). Başlık+yıl (±1) ya da yönetmen+yıl (BBC21) ile eşleşir. */
export function canonListCount(movie: { title: string; originalTitle?: string; year: number; director: string }): number {
  const lists = new Set<ListKey>();
  for (const t of [movie.title, movie.originalTitle ?? ""]) {
    const hits = titleIndex.get(norm(t));
    if (!hits) continue;
    for (const h of hits) if (Math.abs(h.year - movie.year) <= 1) lists.add(h.list);
  }
  const years = directorYear.get(norm(movie.director.split(/ and | & /)[0]));
  if (years && years.includes(movie.year)) lists.add("BBC21");
  return lists.size;
}
