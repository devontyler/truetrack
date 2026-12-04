(function (root) {
  'use strict';

  // Each entry points to the release or recording whose credit was checked.
  // No audio, artwork, reviews, popularity measures or listening history are included.
  const releases = [
    {
      artist: 'Anoushka Shankar', sourceLabel: 'Land of Gold · artist discography',
      sourceUrl: 'https://www.anoushkashankar.com/music/albums/land-of-gold',
      titles: ['Boat To Nowhere', 'Secret Heart']
    },
    {
      artist: 'Aretha Franklin', sourceLabel: 'Lady Soul · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/lady-soul/933585548',
      titles: ['Chain of Fools', '(You Make Me Feel Like) A Natural Woman']
    },
    {
      artist: 'Ayub Ogada', sourceLabel: 'En Mana Kuoyo · Real World Records',
      sourceUrl: 'https://realworldrecords.com/releases/en-mana-kuoyo/',
      titles: ['Kothbiro', 'Obiero']
    },
    {
      artist: 'Beyoncé', sourceLabel: 'Renaissance · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/renaissance/1630005298',
      titles: ['BREAK MY SOUL', 'CUFF IT']
    },
    {
      artist: 'Bob Marley & The Wailers', sourceLabel: 'Exodus · artist discography',
      sourceUrl: 'https://www.bobmarley.com/release/exodus-1977/',
      titles: ['Jamming', 'Three Little Birds', 'One Love/People Get Ready']
    },
    {
      artist: 'Bombino', sourceLabel: 'Nomad · artist Bandcamp',
      sourceUrl: 'https://bombino.bandcamp.com/album/nomad',
      titles: ['Amidinine', 'Azamane Tiliade']
    },
    {
      artist: 'BTS', sourceLabel: 'Map of the Soul: 7 · BIGHIT MUSIC',
      sourceUrl: 'https://ibighit.com/en/bts/discography/detail/map_of_the_soul-7',
      titles: ['Black Swan', 'ON']
    },
    {
      artist: 'Buena Vista Social Club', sourceLabel: 'Buena Vista Social Club · artist discography',
      sourceUrl: 'https://www.buenavistasocialclub.com/albums/buena-vista-social-club/',
      titles: ['Chan Chan', 'Dos Gardenias']
    },
    {
      artist: 'Daft Punk', sourceLabel: 'Discovery · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/discovery/697194953',
      titles: ['Digital Love', 'One More Time', 'Veridis Quo']
    },
    {
      artist: "Fat Freddy's Drop", sourceLabel: 'Based On A True Story · artist Bandcamp',
      sourceUrl: 'https://fatfreddysdrop.bandcamp.com/album/based-on-a-true-story',
      titles: ['Roady', 'Wandering Eye']
    },
    {
      artist: 'Hozier', sourceLabel: 'Hozier · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/hozier/923529751',
      titles: ['Jackie and Wilson', 'Someone New', 'Take Me to Church']
    },
    {
      artist: 'Ichiko Aoba', sourceLabel: 'Windswept Adan concert · artist Bandcamp',
      sourceUrl: 'https://ichikoaoba.bandcamp.com/album/windswept-adan-concert-at-bunkamura-orchard-hall-live',
      titles: ['Pilgrimage (live at Bunkamura Orchard Hall, Tokyo, 2021)', 'Porcelain (live at Bunkamura Orchard Hall, Tokyo, 2021)']
    },
    {
      artist: 'John Coltrane', sourceLabel: 'Blue Train · Blue Note Records',
      sourceUrl: 'https://store.bluenote.com/products/blue-train-by-john-coltrane-blue-note-records',
      titles: ['Blue Train', 'Moment’s Notice']
    },
    {
      artist: 'Joni Mitchell', sourceLabel: 'Blue · Apple Music',
      sourceUrl: 'https://100best.music.apple.com/us/album/14',
      titles: ['A Case of You', 'California', 'River']
    },
    {
      artist: 'Kendrick Lamar', sourceLabel: 'DAMN. · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/damn/1440881722',
      titles: ['DNA.', 'FEAR.', 'HUMBLE.']
    },
    {
      artist: 'Khruangbin', sourceLabel: 'Con Todo El Mundo · artist Bandcamp',
      sourceUrl: 'https://khruangbin.bandcamp.com/album/con-todo-el-mundo-n-s-america-edition',
      titles: ['Como Me Quieres', 'Maria También']
    },
    {
      artist: 'King Gizzard & The Lizard Wizard', sourceLabel: 'Nonagon Infinity · artist Bandcamp',
      sourceUrl: 'https://kinggizzard.bandcamp.com/album/nonagon-infinity-2',
      titles: ['Gamma Knife', 'Robot Stop']
    },
    {
      artist: 'Lauryn Hill', sourceLabel: 'The Miseducation of Lauryn Hill · Apple Music',
      sourceUrl: 'https://100best.music.apple.com/us/album/1',
      titles: ['Doo Wop (That Thing)', 'Ex-Factor']
    },
    {
      artist: 'Makaya McCraven', sourceLabel: 'In These Times · International Anthem',
      sourceUrl: 'https://intlanthem.bandcamp.com/album/in-these-times',
      titles: ['Dream Another', 'This Place That Place']
    },
    {
      artist: 'Mdou Moctar', sourceLabel: 'Afrique Victime · artist Bandcamp',
      sourceUrl: 'https://mdoumoctar.bandcamp.com/album/afrique-victime',
      titles: ['Chismiten', 'Tala Tannam']
    },
    {
      artist: 'Michael Jackson', sourceLabel: 'Thriller · artist store',
      sourceUrl: 'https://store-us.michaeljackson.com/products/thriller-golden-pearl-d2c-exclusive-vinyl',
      titles: ['Beat It', 'Billie Jean', 'Thriller']
    },
    {
      artist: 'Michael Kiwanuka', sourceLabel: 'Love & Hate · artist store',
      sourceUrl: 'https://shop.michaelkiwanuka.com/products/love-hate-10th-anniversary-limited-edition-cassette',
      titles: ['Cold Little Heart', 'Love & Hate']
    },
    {
      artist: 'Miles Davis', sourceLabel: 'Kind of Blue · artist discography',
      sourceUrl: 'https://www.milesdavis.com/albums/kind-of-blue/',
      titles: ['Freddie Freeloader', 'So What']
    },
    {
      artist: 'Nina Simone', sourceLabel: 'Great Women of Song · artist store',
      sourceUrl: 'https://shop.ninasimone.com/products/great-women-of-song-lp',
      titles: ['Feeling Good', 'Four Women', 'I Put a Spell on You']
    },
    {
      artist: 'Nirvana', sourceLabel: 'Nirvana · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/nirvana/1413920644',
      titles: ['Come As You Are', 'Lithium']
    },
    {
      artist: 'Nusrat Fateh Ali Khan & Michael Brook', sourceLabel: 'Mustt Mustt · Real World Records',
      sourceUrl: 'https://realworldrecords.com/releases/mustt-mustt/',
      titles: ['Mustt Mustt (Lost In His Works)', 'Mustt Mustt (Massive Attack Remix)', 'The Game']
    },
    {
      artist: 'Prince and The Revolution', sourceLabel: 'Purple Rain · official Prince discography',
      sourceUrl: 'https://discography.prince.com/albums/purple-rain',
      titles: ["Let's Go Crazy", 'Purple Rain', 'When Doves Cry']
    },
    {
      artist: 'Queen', sourceLabel: 'A Night at the Opera · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/a-night-at-the-opera/6781023399',
      titles: ['Bohemian Rhapsody', 'Love of My Life']
    },
    {
      artist: 'Sade', sourceLabel: 'Diamond Life · artist discography',
      sourceUrl: 'https://www.sade.com/music/diamond-life',
      titles: ['Hang On to Your Love', 'Smooth Operator', 'Your Love Is King']
    },
    {
      artist: 'Selena', sourceLabel: 'Ones · Apple Music',
      sourceUrl: 'https://music.apple.com/us/album/amor-prohibido/714819386?i=714819656',
      titles: ['Amor Prohibido', 'Bidi Bidi Bom Bom']
    },
    {
      artist: 'Shakira', sourceLabel: 'Ojos Así · Apple Music',
      sourceUrl: 'https://music.apple.com/us/song/192683270',
      titles: ['Ojos Así']
    },
    {
      artist: 'Sufjan Stevens', sourceLabel: 'Carrie & Lowell · artist Bandcamp',
      sourceUrl: 'https://sufjanstevens.bandcamp.com/album/carrie-lowell',
      titles: ['Death with Dignity', 'Fourth of July']
    },
    {
      artist: 'Taylor Swift', sourceLabel: "Blank Space (Taylor's Version) · Apple Music",
      sourceUrl: 'https://music.apple.com/us/song/1708308993',
      titles: ["Blank Space (Taylor's Version)"]
    },
    {
      artist: 'The Beatles', sourceLabel: 'Come Together · artist discography',
      sourceUrl: 'https://www.thebeatles.com/come-together',
      titles: ['Come Together']
    },
    {
      artist: 'The Beatles', sourceLabel: 'Here Comes the Sun · artist discography',
      sourceUrl: 'https://www.thebeatles.com/here-comes-sun',
      titles: ['Here Comes the Sun']
    },
    {
      artist: 'The Beatles', sourceLabel: 'Something · artist discography',
      sourceUrl: 'https://www.thebeatles.com/something',
      titles: ['Something']
    },
    {
      artist: 'Tinariwen', sourceLabel: 'Amassakoul · artist Bandcamp',
      sourceUrl: 'https://tinariwen.bandcamp.com/album/amassakoul',
      titles: ["Amassakoul 'N'Ténéré", 'Chet Boghassa']
    },
    {
      artist: "Youssou N'Dour feat. Neneh Cherry", sourceLabel: '7 Seconds · Apple Music',
      sourceUrl: 'https://music.apple.com/us/song/197999529',
      titles: ['7 Seconds']
    }
  ];

  const recordings = releases.flatMap(({ artist, titles, sourceUrl, sourceLabel }) =>
    titles.map(title => ({ artist, title, sourceUrl, sourceLabel }))
  );

  if (typeof module === 'object' && module.exports) module.exports = recordings;
  else root.TrueTrackCatalog = recordings;
})(globalThis);
