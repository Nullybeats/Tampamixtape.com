import { selections2026 } from './selections-2026'

/**
 * Tampa Mixtape: Best of 2026
 *
 * Editorial copy is Randy's, reproduced verbatim. Do not rewrite it.
 * Paragraph strings support a tiny inline markup: *italic* and **bold**.
 */
export const bestOf2026 = {
  year: 2026,
  slug: '2026',
  path: '/best-of/2026',
  title: 'Tampa Mixtape: Best of 2026',
  shortTitle: 'Best of 2026',
  subheading: '100 songs. 100 artists. One incredible year of Tampa Bay music.',
  byline: { name: 'Randy Ojeda', role: 'Founder & Curator' },
  publishedAt: '2026-12-10',

  artwork: '/best-of/2026/artwork.jpg',
  shareImage: '/best-of/2026/share.jpg',

  // Hero "Listen on Apple Music" button (falls back to Spotify if this is ever emptied)
  apple: {
    playlistUrl: 'https://music.apple.com/us/playlist/tampa-mixtape-best-of-2026/pl.u-E6V3IMyrANv',
  },

  // Short clip that plays when the reader clicks the closing line "TAMPA, THIS IS FOR YOU."
  closingVideo: {
    src: '/best-of/2026/tampa-this-is-for-you.mp4',
    poster: '/best-of/2026/tampa-this-is-for-you.jpg',
    title: 'Tampa, this is for you',
  },

  spotify: {
    playlistId: '7LGAFd91mnJq96jC8FNIFH',
    playlistUrl: 'https://open.spotify.com/playlist/7LGAFd91mnJq96jC8FNIFH',
  },

  seo: {
    title: 'Best of 2026: The 100 Songs That Defined Our Year | Tampa Mixtape',
    description:
      "1,947 songs. 232 artists. Nearly 100 hours of Tampa Bay music. Discover Tampa Mixtape's curated selection of 100 favorite songs from 100 local artists in 2026.",
  },

  stats: {
    songsConsidered: 1947,
    artistsConsidered: 232,
    releases: 913,
    singles: 715,
    albums: 198,
    hoursConsidered: { hours: 96, minutes: 24 },
    songsEliminated: 1847,
    eliminationRate: 94.86,
    finalSelections: 100,
    featuredArtists: 100,
    finalRuntime: { hours: 5, minutes: 22 },
  },

  // The curation funnel, in order.
  funnel: [
    { value: 1947, label: 'Songs considered' },
    { value: 232, label: 'First cut' },
    { value: 119, label: 'Second cut' },
    { value: 108, label: 'Third cut' },
    { value: 107, label: 'Final round' },
    { value: 100, label: 'Final selections' },
  ],

  editorial: {
    standfirst: '1,947 songs. 232 artists. 100 selections. One incredible year of Tampa Bay music.',

    intro: [
      'When I started Tampa Mixtape, I wanted to answer a deceptively simple question: What does Tampa sound like right now?',
      "Over the past year, I've made it my mission to discover, document and celebrate the music coming out of Tampa Bay. Across genres, neighborhoods and scenes. From internationally recognized artists to people putting out their very first record.",
      'The deeper I went, the more I realized just how much incredible music was being made in our own backyard, and how much of it deserved a bigger audience.',
    ],

    numbers: {
      heading: '2026 by the Numbers',
      list: [
        '1,947 unique songs',
        '232 artists',
        '913 releases',
        '715 singles',
        '198 albums',
        '96 hours and 24 minutes of music',
      ],
      paragraphs: [
        "That's more than four consecutive days of Tampa Bay music without hearing the same song twice.",
        "Finding 100 great songs wasn't the difficult part. Leaving behind 1,847 was.",
      ],
    },

    oneSong: {
      heading: 'One Song. One Artist.',
      paragraphs: [
        'The most important rule I established for this collection was that each artist could only have one song as a primary artist.',
        'There were artists who released multiple records I absolutely loved this year. There were albums that could have easily occupied five or six spots on this playlist. But I wanted this collection to be as much about discovery as it was about celebrating my favorite songs.',
        "I want someone who comes here for Rod Wave or DESTIN CONRAD to leave as a fan of a local artist they've never heard of.",
        'The first round of cuts brought 1,947 songs down to 232. From there, 232 became 119. Then 108. Then 107.',
        'Finally, shortly after two in the morning, I made the last cuts.',
        '100 songs from 100 artists. Five hours and 22 minutes of music.',
        'No rankings. Just my favorite music from Tampa Bay in 2026.',
      ],
    },

    notes: {
      heading: 'Notes From the Mixtape',
      intro: 'A few records, artists and moments that stuck with me throughout the process.',
      // `selectionId` ties each note to an entry in selections-2026.js for artwork and links.
      // Artist and song are written exactly as they appear in the editorial.
      entries: [
        {
          selectionId: 'bill-franku',
          artist: 'bill.',
          song: 'Franku',
          paragraphs: [
            'A wonderfully washed-out indie track that I kept coming back to. One of those records that makes you want to disappear into your headphones for a little while. Exactly the kind of discovery that makes digging through nearly 2,000 songs worthwhile.',
          ],
        },
        {
          selectionId: 'youngin-chriso-goals',
          artist: "Youngin' Chriso",
          song: 'Goals',
          paragraphs: [
            '“In case you didn\'t know.”',
            'Sometimes a record has you before it even really gets going. Youngin\' Chriso had me right there.',
          ],
        },
        {
          selectionId: 'the-don-t-belongs-trustfundcrustpunk',
          artist: "The Don't Belongs",
          song: 'TrustfundCrustpunk',
          paragraphs: [
            'A band that describes itself as having been born in the spaceship above 2001 making fun of trust fund punks whose parents own homes in Hyde Park.',
            "If that's not Tampa music journalism writing itself, I don't know what is.",
          ],
        },
        {
          selectionId: 'cozy-in-the-black-october',
          artist: 'COZY IN THE BLACK',
          song: 'October',
          paragraphs: [
            "COZY IN THE BLACK might just be the best post-punk band in Tampa right now. And I'd like to think I know a thing or two about post-punk.",
            '“October” makes a pretty convincing argument.',
          ],
        },
        {
          selectionId: 'jay-browne-g-fresh',
          artist: 'Jay Browne',
          song: 'G FRESH',
          video: { provider: 'youtube', id: '1cMs3MI9a2M', title: 'Jay Browne — G FRESH (Official Video)' },
          paragraphs: [
            'Produced by Jordan Patrick, “G FRESH” is one of my favorite hip-hop records to come out of Tampa this year. The accompanying music video might also be my pick for Tampa music video of the year.',
            'Some records deserve to be seen as much as they deserve to be heard.',
          ],
        },
        {
          selectionId: 'summer-hoop-the-pursuit-of-misery',
          artist: 'Summer Hoop',
          song: 'The Pursuit Of Misery',
          paragraphs: [
            'Consider this your opportunity to get on the Summer Hoop bandwagon early.',
            "There's something special here, and I have a feeling we're going to be hearing a lot more from her in the years to come.",
          ],
        },
        {
          selectionId: 'pusha-preme-all-on-me',
          artist: 'Pusha Preme feat. J Creek',
          song: 'All On Me',
          paragraphs: [
            "Full disclosure: I'm biased. I released this record through my Randy Ojeda ESQ project.",
            "But it was also my most-played song of 2026, and there's a reason I wanted to be involved with it in the first place.",
          ],
        },
        {
          selectionId: 'tom-g-bag-religious',
          artist: 'Tom. G',
          song: 'Bag Religious',
          paragraphs: [
            "Tom. G's name seems to pop up everywhere when you're digging through Tampa music. Even with a one-song-per-artist rule, his presence is felt throughout this collection.",
            'Few artists are as synonymous with Tampa hip-hop. His continued presence across generations of local music speaks for itself.',
          ],
        },
        {
          selectionId: 'tampa-tony-jook',
          artist: 'Tampa Tony',
          song: 'JOOK!',
          paragraphs: [
            'Some things are just Tampa.',
            "Jook music is part of our city's cultural fabric, and Tampa Tony is one of the artists responsible for that. Celebrating Tampa music in 2026 also means celebrating the traditions that helped shape it.",
          ],
        },
        {
          selectionId: 'sam-e-hues-god-s-hands',
          artist: 'sam e hues',
          song: "God's Hands",
          paragraphs: [
            'Getting Freddie Gibbs on a record is an accomplishment. Making a record with Freddie Gibbs that earns its place among my favorite songs of the year is another thing entirely.',
            'My pick for Tampa collaboration of the year.',
          ],
        },
        {
          selectionId: 'nino-breeze-type-a-n-a',
          artist: 'Nino Breeze',
          song: 'Type A N***a',
          paragraphs: [
            "Re-released as part of his *OMERTÁ* album, this was, to me, easily the biggest record to come out of Tampa's streets this year.",
            'A record that feels impossible to leave out of any conversation about Tampa hip-hop in 2026.',
          ],
        },
        {
          selectionId: 'six-feet-under-unmistakable-smell-of-death',
          artist: 'Six Feet Under',
          song: 'Unmistakable Smell of Death',
          paragraphs: [
            'Before much of the world knew Tampa for its contemporary hip-hop scene, metalheads around the globe knew Tampa as one of the capitals of death metal.',
            "Decades later, that tradition is still alive. Six Feet Under's inclusion is a reminder of the incredible musical history we have right here.",
          ],
        },
        {
          selectionId: 'ramtha-infinite-energy',
          artist: 'Ramtha',
          song: 'Infinite Energy',
          paragraphs: [
            'And the torch continues to burn.',
            "As a lifelong metalhead, one of my favorite things about putting this collection together was hearing the artists carrying Tampa's heavy music tradition forward. Ramtha is one of the reasons I'm excited about its future.",
          ],
        },
        {
          selectionId: 'peace-cult-siren-song',
          artist: 'Peace Cult',
          song: 'Siren Song',
          paragraphs: [
            'Infectiously catchy indie rock that deserves a much bigger audience.',
            'Girls to the front. More of this, please.',
          ],
        },
        {
          selectionId: 'kalib-music-high-rate',
          artist: 'Kalib Music',
          song: 'High Rate',
          paragraphs: [
            "Some of the most exciting things happening in Tampa music aren't just coming from individual artists, but from the creative communities forming around them.",
            'Kalib Music continues to put out great records from Benton Media Lounge, another example of the infrastructure being built right here by people who genuinely care about local music.',
          ],
        },
        {
          selectionId: 'gabriel-jacoby-lets-talk-about-it',
          artist: 'Gabriel Jacoby',
          song: "let's talk about it",
          paragraphs: [
            'My Tampa Bay breakout artist of the year.',
            "Every once in a while, you hear an artist and get the feeling that you're witnessing the beginning of something much bigger.",
            'Future Grammy winner.',
            'You heard it here first.',
          ],
        },
      ],
    },

    closing: [
      {
        heading: 'There Is No One Tampa Sound',
        paragraphs: [
          'One of my favorite things about this collection is how ridiculous it looks on paper.',
          'Rod Wave and Six Feet Under. DESTIN CONRAD and Anberlin. Tampa Tony and Ortrotasce. Tom. G and Have Gun, Will Travel.',
          'Hip-hop. Death metal. Indie rock. R&B. Punk. Electronic. Local legends. International stars. Underground heroes. The next generation.',
          'All sharing the same stage.',
          "There isn't one sound that defines Tampa Bay. Our musical identity is the sum of all these different communities, histories, influences and creative people.",
          "That's what makes this place special. And that's what I hope this playlist captures.",
        ],
      },
      {
        heading: 'More Than a Playlist',
        paragraphs: [
          'My hope is that this becomes an annual tradition.',
          'Years from now, I want people to be able to look back at these collections and discover what Tampa Bay sounded like at a particular moment in time.',
          'Some of these artists might be household names by then. Some of these songs might become local classics. Some might remain little-known gems waiting for someone else to discover them.',
          'Whatever happens, this collection will be here.',
          "This might be the most ridiculous thing I've ever done in the name of loving music and loving this city.",
          "And I'd do it all over again.",
          'To every artist who released music this year, whether you made this playlist or not: thank you for creating. Thank you for giving our city a soundtrack.',
          "I'm so fucking proud of the music coming out of Tampa Bay.",
          '**TAMPA, THIS IS FOR YOU.**',
        ],
      },
    ],

    signoff: '— Randy Ojeda, Founder & Curator, Tampa Mixtape',
  },

  selections: selections2026,
}
