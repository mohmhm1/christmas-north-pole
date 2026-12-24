// The board: four sets of the same six categories, five clues each, 100 to 500. Each new game takes the next set.
// Edit freely; keep `a` short, it's what the host reads out.
window.JEOPARDY = { sets: [
  { categories: [
    { name: "Christmas Movies", clues: [
      { value: 100, q: "Kevin McCallister defends his house from two burglars after his family flies off without him.", a: "Home Alone" },
      { value: 200, q: "Buddy leaves the North Pole to find his father in New York City in this 2003 film.", a: "Elf" },
      { value: 300, q: "In “It’s a Wonderful Life”, an angel gets his wings every time one of these rings.", a: "A bell" },
      { value: 400, q: "Ralphie wants a Red Ryder BB gun more than anything in this 1983 film.", a: "A Christmas Story" },
      { value: 500, q: "Michael Caine plays Scrooge opposite Kermit the Frog in this 1992 film.", a: "The Muppet Christmas Carol" } ] },
    { name: "Carols & Songs", clues: [
      { value: 100, q: "In “Jingle Bells”, this many horses pull the open sleigh.", a: "One" },
      { value: 200, q: "On the first day of Christmas, my true love gave to me this bird in a pear tree.", a: "A partridge" },
      { value: 300, q: "Frosty the Snowman came to life when this was placed on his head.", a: "An old silk hat" },
      { value: 400, q: "This carol was first performed in Oberndorf, Austria, on Christmas Eve 1818.", a: "Silent Night" },
      { value: 500, q: "Good King Wenceslas looked out on the feast of this saint.", a: "Saint Stephen" } ] },
    { name: "Traditions & History", clues: [
      { value: 100, q: "Tradition says you kiss someone when you meet under this plant.", a: "Mistletoe" },
      { value: 200, q: "In the famous poem, these were hung by the chimney with care.", a: "Stockings" },
      { value: 300, q: "The decorated Christmas tree is usually traced to this country.", a: "Germany" },
      { value: 400, q: "Boxing Day falls on this date.", a: "December 26" },
      { value: 500, q: "Every year Norway sends a giant tree to Trafalgar Square in this city.", a: "London" } ] },
    { name: "Food & Treats", clues: [
      { value: 100, q: "This striped treat is shaped like a shepherd’s crook.", a: "A candy cane" },
      { value: 200, q: "Eggs, cream, sugar and nutmeg go into this holiday drink.", a: "Eggnog" },
      { value: 300, q: "Panettone, the tall sweet bread, comes from this country.", a: "Italy" },
      { value: 400, q: "A French bûche de Noël is a cake made to look like this.", a: "A log" },
      { value: 500, q: "Many families in Japan order Christmas dinner from this American fast-food chain.", a: "KFC" } ] },
    { name: "Santa & Reindeer", clues: [
      { value: 100, q: "This reindeer’s nose was bright enough to guide the sleigh.", a: "Rudolph" },
      { value: 200, q: "Counting Rudolph, Santa has this many named reindeer.", a: "Nine" },
      { value: 300, q: "This reindeer shares a name with the winged archer of Valentine’s Day.", a: "Cupid" },
      { value: 400, q: "The original Saint Nicholas was a bishop in what is now this country.", a: "Turkey" },
      { value: 500, q: "“Santa Claus” comes from this Dutch name.", a: "Sinterklaas" } ] },
    { name: "Winter & the World", clues: [
      { value: 100, q: "A snowflake usually has this many arms.", a: "Six" },
      { value: 200, q: "In this half of the world, Christmas falls in summer.", a: "The Southern Hemisphere" },
      { value: 300, q: "The aurora borealis is better known by this name.", a: "The northern lights" },
      { value: 400, q: "This is the name for the shortest day of the year.", a: "The winter solstice" },
      { value: 500, q: "Rovaniemi, which calls itself the official hometown of Santa Claus, is in this country.", a: "Finland" } ] },
  ] },
  { categories: [
    { name: "Christmas Movies", clues: [
      { value: 100, q: "He steals Christmas from the Whos of Whoville.", a: "The Grinch" },
      { value: 200, q: "Tim Allen puts on the suit and becomes Santa by accident in this 1994 film.", a: "The Santa Clause" },
      { value: 300, q: "Tom Hanks plays the conductor, and several others, in this 2004 animated train ride.", a: "The Polar Express" },
      { value: 400, q: "Bruce Willis spends Christmas Eve crawling through the vents of Nakatomi Plaza.", a: "Die Hard" },
      { value: 500, q: "A young Natalie Wood doubts that Kris Kringle is real in this 1947 film.", a: "Miracle on 34th Street" } ] },
    { name: "Carols & Songs", clues: [
      { value: 100, q: "One foggy Christmas Eve, Santa asked Rudolph to do this.", a: "Guide his sleigh" },
      { value: 200, q: "Mariah Carey released this hit in 1994.", a: "All I Want for Christmas Is You" },
      { value: 300, q: "Bing Crosby’s recording of this Irving Berlin song is often called the best-selling single ever.", a: "White Christmas" },
      { value: 400, q: "The Ukrainian song “Shchedryk” became this English carol.", a: "Carol of the Bells" },
      { value: 500, q: "Add up every gift across all twelve days in “The Twelve Days of Christmas” and you get this number.", a: "364" } ] },
    { name: "Traditions & History", clues: [
      { value: 100, q: "This calendar counts down December with little doors.", a: "An Advent calendar" },
      { value: 200, q: "Charles Dickens gave us this miser, who says “Bah! Humbug!”", a: "Ebenezer Scrooge" },
      { value: 300, q: "Christmas trees caught on in Britain after a picture of this queen’s family with theirs.", a: "Queen Victoria" },
      { value: 400, q: "This red-leaved Christmas plant is native to Mexico.", a: "The poinsettia" },
      { value: 500, q: "For nine nights in Mexico, neighbors re-enact Mary and Joseph’s search for shelter in this tradition.", a: "Las Posadas" } ] },
    { name: "Food & Treats", clues: [
      { value: 100, q: "Children leave these out for Santa, with milk.", a: "Cookies" },
      { value: 200, q: "Walls of spiced dough and frosting for mortar make this edible building.", a: "A gingerbread house" },
      { value: 300, q: "These roast on an open fire in “The Christmas Song”.", a: "Chestnuts" },
      { value: 400, q: "Stollen, a fruit bread dusted with sugar, comes from this country.", a: "Germany" },
      { value: 500, q: "A British Christmas pudding is traditionally doused in this and set alight.", a: "Brandy" } ] },
    { name: "Santa & Reindeer", clues: [
      { value: 100, q: "These small helpers build the toys.", a: "Elves" },
      { value: 200, q: "When Santa laughs in the famous poem, his belly shakes like a bowl full of this.", a: "Jelly" },
      { value: 300, q: "This reindeer is named for an icy visitor with a tail that streaks past the sun.", a: "Comet" },
      { value: 400, q: "This military command tracks Santa’s flight every Christmas Eve.", a: "NORAD" },
      { value: 500, q: "Rudolph was created in 1939 for this Chicago-based retailer.", a: "Montgomery Ward" } ] },
    { name: "Winter & the World", clues: [
      { value: 100, q: "Stack three snowballs and add a carrot to make this.", a: "A snowman" },
      { value: 200, q: "These birds live near the South Pole, never the North Pole.", a: "Penguins" },
      { value: 300, q: "This is a dome-shaped house built of snow blocks.", a: "An igloo" },
      { value: 400, q: "The North Pole sits in the middle of this ocean.", a: "The Arctic Ocean" },
      { value: 500, q: "Kiritimati, one of the first places to see Christmas Day, belongs to this island nation.", a: "Kiribati" } ] },
  ] },
  { categories: [
    { name: "Christmas Movies", clues: [
      { value: 100, q: "Olaf the snowman dreams of summer in this Disney film.", a: "Frozen" },
      { value: 200, q: "Jack Skellington finds a door to Christmas Town in this 1993 film.", a: "The Nightmare Before Christmas" },
      { value: 300, q: "Clark Griswold covers his house in 25,000 lights in this 1989 film.", a: "National Lampoon’s Christmas Vacation" },
      { value: 400, q: "Arnold Schwarzenegger hunts for a Turbo Man doll in this 1996 film.", a: "Jingle All the Way" },
      { value: 500, q: "Hugh Grant dances through 10 Downing Street in this 2003 film.", a: "Love Actually" } ] },
    { name: "Carols & Songs", clues: [
      { value: 100, q: "You better watch out, you better not cry, because of this.", a: "Santa Claus is coming to town" },
      { value: 200, q: "With nothing else to give, a boy plays his drum in this song.", a: "The Little Drummer Boy" },
      { value: 300, q: "José Feliciano sings in Spanish and English in this 1970 song.", a: "Feliz Navidad" },
      { value: 400, q: "Brenda Lee was 13 when she recorded this song.", a: "Rockin’ Around the Christmas Tree" },
      { value: 500, q: "In 1965, astronauts played “Jingle Bells” on a harmonica here.", a: "In space (aboard Gemini 6)" } ] },
    { name: "Traditions & History", clues: [
      { value: 100, q: "A star or this winged figure usually tops the tree.", a: "An angel" },
      { value: 200, q: "Everyone draws a name and gives one anonymous gift in this exchange.", a: "Secret Santa" },
      { value: 300, q: "Italian-American families eat a Christmas Eve feast of seven of these.", a: "Fishes" },
      { value: 400, q: "In Iceland, the giant Yule version of this pet eats anyone without new clothes.", a: "A cat" },
      { value: 500, q: "The first commercial Christmas card was sold in 1843 in this country.", a: "England" } ] },
    { name: "Food & Treats", clues: [
      { value: 100, q: "Marshmallows float on top of this hot drink.", a: "Hot chocolate" },
      { value: 200, q: "This tart red berry becomes the sauce beside the turkey.", a: "The cranberry" },
      { value: 300, q: "These potato pancakes are fried for Hanukkah.", a: "Latkes" },
      { value: 400, q: "Mexican families gather to make these, corn dough steamed in husks.", a: "Tamales" },
      { value: 500, q: "Puerto Rico’s creamy Christmas drink of coconut and rum goes by this name.", a: "Coquito" } ] },
    { name: "Santa & Reindeer", clues: [
      { value: 100, q: "Santa comes into the house this way.", a: "Down the chimney" },
      { value: 200, q: "Naughty children are said to get a lump of this.", a: "Coal" },
      { value: 300, q: "Santa makes a list and checks it this many times.", a: "Twice" },
      { value: 400, q: "These two reindeer are named for thunder and lightning.", a: "Donner and Blitzen" },
      { value: 500, q: "Adult male reindeer usually shed their antlers by Christmas, so Santa’s team is probably this.", a: "Female" } ] },
    { name: "Winter & the World", clues: [
      { value: 100, q: "These spikes of ice hang from the roof.", a: "Icicles" },
      { value: 200, q: "Strap these wide frames to your boots to walk on deep snow.", a: "Snowshoes" },
      { value: 300, q: "Under its white fur, a polar bear’s skin is this color.", a: "Black" },
      { value: 400, q: "Wilson Bentley of Vermont photographed more than 5,000 of these.", a: "Snowflakes" },
      { value: 500, q: "On Christmas night in 1776, George Washington crossed this river.", a: "The Delaware" } ] },
  ] },
  { categories: [
    { name: "Christmas Movies", clues: [
      { value: 100, q: "Charlie Brown picks out a small, scrawny one of these.", a: "A Christmas tree" },
      { value: 200, q: "Kevin gets lost in this city in “Home Alone 2”.", a: "New York" },
      { value: 300, q: "This is the name of the Grinch’s dog.", a: "Max" },
      { value: 400, q: "Buddy the Elf’s four food groups are candy, candy canes, candy corns and this.", a: "Syrup" },
      { value: 500, q: "James Stewart plays this man, who learns what Bedford Falls would be without him.", a: "George Bailey" } ] },
    { name: "Carols & Songs", clues: [
      { value: 100, q: "Deck the halls with boughs of this.", a: "Holly" },
      { value: 200, q: "In “We Wish You a Merry Christmas”, the carolers demand this pudding.", a: "Figgy pudding" },
      { value: 300, q: "Grandma got run over by this.", a: "A reindeer" },
      { value: 400, q: "He sang “Last Christmas” with Wham! in 1984.", a: "George Michael" },
      { value: 500, q: "On the twelfth day, my true love gave to me twelve of these.", a: "Drummers drumming" } ] },
    { name: "Traditions & History", clues: [
      { value: 100, q: "Guests compete for the worst one of these knitted garments at a holiday party.", a: "An ugly sweater" },
      { value: 200, q: "New York’s most famous Christmas tree stands at this plaza.", a: "Rockefeller Center" },
      { value: 300, q: "At a British Christmas dinner, two people pull this until it bangs.", a: "A Christmas cracker" },
      { value: 400, q: "An ornament shaped like this green snack is hidden in the tree for luck.", a: "A pickle" },
      { value: 500, q: "Many Orthodox Christians celebrate Christmas on this January date.", a: "January 7" } ] },
    { name: "Food & Treats", clues: [
      { value: 100, q: "This vegetable makes a good nose for a snowman.", a: "A carrot" },
      { value: 200, q: "This spice comes in sticks, handy for stirring cider.", a: "Cinnamon" },
      { value: 300, q: "This dense loaf of nuts and dried fruit is famous for being regifted.", a: "Fruitcake" },
      { value: 400, q: "A Christmas ham is often studded with these small dried flower buds.", a: "Cloves" },
      { value: 500, q: "Mince pies once really did contain this.", a: "Meat" } ] },
    { name: "Santa & Reindeer", clues: [
      { value: 100, q: "Santa travels in this.", a: "A sleigh" },
      { value: 200, q: "This reindeer is called first in “A Visit from St. Nicholas”.", a: "Dasher" },
      { value: 300, q: "Haddon Sundblom painted Santa for this soda company, starting in 1931.", a: "Coca-Cola" },
      { value: 400, q: "In 1897, a newspaper told this eight-year-old girl that yes, there is a Santa Claus.", a: "Virginia" },
      { value: 500, q: "In Italy, this kindly witch brings gifts on the eve of Epiphany.", a: "La Befana" } ] },
    { name: "Winter & the World", clues: [
      { value: 100, q: "On the Fahrenheit scale, water freezes at this temperature.", a: "32 degrees" },
      { value: 200, q: "The Iditarod sled dog race crosses this state.", a: "Alaska" },
      { value: 300, q: "In North America, wild reindeer go by this name.", a: "Caribou" },
      { value: 400, q: "Soldiers stopped fighting for a Christmas truce in 1914, during this war.", a: "World War I" },
      { value: 500, q: "At the North Pole, the sun rises and sets this many times a year.", a: "Once" } ] },
  ] },
] };
