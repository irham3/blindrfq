# BlindRFQ design references

Principles only. No layout, asset or type is copied. All links opened on 2026-12-20.

## 1. "redacted itinerary", Eric Motil (Dribbble)
https://dribbble.com/shots/5371706-redacted-itinerary

- Seen: photocopied two-column schedule, typewriter text, rough marker strikes, yellow highlight, side reference numbers.
- Take: a bar covers a real line at that line's own length, so the sheet keeps its rhythm while sealed. A document ID in the margin.
- Change: flat, exact bars instead of scrawl. No scan grain or handwriting. Bar length is fixed per field so it never leaks the size of the value.

## 2. "Redacted", jodierizky (Dribbble)
https://dribbble.com/shots/25032409-Redacted

- Seen: near-black field, large white wordmark, one tilted red "REDACTED" tag over part of it.
- Take: on near-black, a single red mark is enough to set the focal point.
- Change: vermilion means state (sealed to opened, winning quote), never a sticker. No tilt, no illustration.

## 3. CLR3 OTC desk page (product site)
https://clr3.org/custom-development/otc-crypto-exchange

- Seen: dark page with an "RFQ-0147" panel: request terms left, dealer quotes right, then pre-trade checks. Numbered figures.
- Take: terms and quotes visible together; quote lifetime, "no quote" and limit status written as words.
- Change: a paper sheet, not an app window with traffic-light dots. Quotes stay barred until opening, with no early "best" highlight.

## 4. "The DJ & the War Crimes", Gladeye for Rolling Stone (Awwwards SOTD)
https://www.awwwards.com/sites/the-dj-the-war-crimes

- Seen: listing opened. The live story showed only a solid vermilion-red loading field here, so its layout and motion were not reviewed.
- Take: one saturated red can own a whole moment in an investigative, document-led piece.
- Change: keep a full vermilion field, if used at all, for the single opening event. No blocking loader.

## 5. Deribit Block RFQ (CoinDesk product report)
https://www.coindesk.com/markets/2025/03/06/deribit-launches-block-rfq-system-to-improve-liquidity-for-large-over-the-counter-trades

- Read as a flow reference, not a visual one: several makers, partial quotes, multi-leg requests.
- Take: the quote table needs a row per maker and room for size filled.
- Change: show partial fills only if the contracts support them.

## 6. Aztec, home page
https://aztec.network

- Seen: a soft blurred mosaic fills the first screen under one large statement about moving unseen.
- Take: the backdrop can say "something is hidden here" by itself, with very little text over it.
- Change: hard-edged redaction blocks in perspective, not a blur. One vermilion entry carries the meaning.

## 7. Zama, home page
https://www.zama.org

- Seen: a full-bleed gradient field, short headline at left, two figures in cards.
- Take: headline on the calm left side, the product object elsewhere, backdrop edge to edge.
- Change: dark ledger, no gradient field and no figures, since this testnet app has none to report.

## The hero backdrop
A WebGL fragment shader draws a ledger in perspective: rows of redaction blocks, a line that compares them without opening any, and one entry per pass sliding out in vermilion, the move the logo makes. It loads separately, stops when off screen, caps pixel ratio at 1.5, shows one still frame under reduced motion and falls back to ruled lines without WebGL.

## Shared rules for the build
- Layout: one centred sheet per RFQ on near-black; terms, then quote rows, then the outcome. Reference number in the margin.
- Type: a text face for the sheet plus tabular figures for price and size. Pick after testing three candidates on real quote rows.
- Rhythm: fixed baseline, ruled rows, sealed and open rows the same height so nothing jumps.
- Motion: bars retract left to right once, on opening, in row order. Reduced motion swaps to the value instantly.
- Accessibility: a barred cell carries a text label ("sealed"), and the DOM holds no plaintext behind the bar.

## Tender table round (23 December 2026)
The site used this design until 26 December. It replaced the ledger described above, and the steel boxes below replaced it.

### What each object stands for

| Object on the scene | The real thing | What its movement means |
|---|---|---|
| Four boxes, "Buyer A" to "Buyer D" | Each invited buyer's encrypted bid | A door opens only for someone the contract lets decrypt that bid |
| Dark box, "Seller's minimum" | The encrypted reserve | Opens only for the seller |
| Card, "Your bid" | The amount you set | Drops into box B when the bid is encrypted and sent |
| Brass balance, "BlindRFQ contract" | The contract comparing encrypted bids | Further down the page each comparison tips it. In the first scene it only sways |
| Blue shutter, "Comparing locked bids" | Settlement: the comparison runs on encrypted values | Comes down while nobody, the contract included, can read a bid |
| Padlocks and keys | Zama access rights | A key means "can decrypt", a lock means "cannot" |
| Red wall, window light, table | Nothing. Background | Stays still |

### Cold read, 23 December 2026

Two readers who knew nothing about the project saw the first screen on desktop and phone.

| Question | Full screen | Headline and intro covered |
|---|---|---|
| What does it do | Sells a big batch of tokens by sealed bids, a contract picks, outsiders never learn the price | A sealed-bid auction on a blockchain, a contract picks the winner |
| Who is it for | Holders with a large block: treasuries, funds, OTC desks, and the buyers they invite | People who trade larger blocks and don't want rivals to see their price |
| Objects | Boxes, minimum, contract and bid card all right | All right |
| First press | Set a bid, then "Lock in my bid" | "Lock in my bid" |

Both passed on the first round. What confused them, and the change made:

- "Best" bid was undefined. The page now says the highest bid wins.
- It was unclear whether 301,200 was a total. The label now says "total bid", and the fine print says test tokens.
- "Open the desk" meant nothing. It is now "Open the app".
- The bid card floated by the balance. It now hangs over box B.
- Still open: "RFQ" is trade jargon in the name, and the box labels are small on a phone.

### Objects in Balance, Andy Lipe
https://www.behance.net/gallery/135490145/

- Seen: real objects stacked in daylight, with a window's shadow across a plain wall.
- Take: daylight on a coloured wall, so a room is implied without drawing one.
- Change: the wall is the logo's vermilion, and the objects are things a tender uses.

### Balanced, Chris Ky
https://www.behance.net/gallery/249726935/

- Seen: simple solids balanced on one warm ground colour.
- Take: one ground colour per scene, and weight shown by position.
- Change: a working brass balance, and one paint colour per maker.

### Agora auction house, Daniela Stoitseva
https://dribbble.com/shots/26250607

- Seen: an auction identity set in an engraved serif on marble.
- Take: type that belongs to the saleroom.
- Change: a heavy slab from auction bills, on enamel and paper instead of marble.

### Portion, Griflan
Awwwards Site of the Day, 25 July 2018. Seen as a thumbnail only.

- Seen: a drawn auction-house front on navy.
- Take: the place itself can carry the first screen.
- Change: the visitor stands at the table and works the boxes.

Pinterest showed a blank page when signed out, so nothing here comes from it.

## Steel box round (26 December 2026)
The site uses this design. All five were opened and captured at 1280x800 before any CSS.

| Reference | What it gave |
|---|---|
| [T3 Code](https://t3.codes/) | Near-black base, a large tight headline and a real control as the main object of a screen |
| [Better Stack](https://betterstack.com/) | One lit scene behind a left aligned headline, then light sections with framed product UI |
| [Teenage Engineering TP-7](https://teenage.engineering/products/tp-7) | Black metal under low light, engraved labels and one small red point that means something |
| [Turnkey](https://www.turnkey.com/) | A studio lit 3D object for a security product, with sober type |
| [Ledger](https://www.ledger.com/), [Linear](https://linear.app/) | White main button on dark, a neutral interface and a rare accent |

- World: four steel bid boxes on a dark desk. A bid goes in through the slot, and a door opens only for someone who holds the key.
- Colour: graphite with cool light grey sections. Vermilion marks the bid that wins, and one bar of the logo.
- Type: Mona Sans for text and headings, Geist Mono for amounts, hashes and code.
- Hero: an order ticket beside the same boxes seen twice, by you and by BNB Chain.
- Motion: Three.js draws the boxes, GSAP runs the example sale and the scroll scene, Motion swaps text and Lenis smooths the scroll. The page has a pause button. Reduced motion shows the finished sale, and a flat drawing stands in when WebGL is missing.
