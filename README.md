# Portlance Exports — website

Static multi-page site for portlanceexports.com (black pepper and green cardamom exporters).
No build step and no server code: Vercel serves the files as they are. Every push to `main` redeploys.

## Pages
- `index.html`: home: hero slider, our spices, story teaser, values, why choose us, sample banner, products
- `products.html`: product cards and specification table
- `product.html?p=black-pepper` / `?p=green-cardamom`: product detail (gallery, highlights, packing, enquire)
- `story.html`: our story, values and how each lot is handled
- `contact.html`: quote / sample request form (`?product=…` and `?type=Sample` pre-fill it)

Shared: `css/site.css`, `js/site.js` (header, slider, reveal-on-scroll, product data, form), `img/`.
Product copy and specs live in `PRODUCTS` in `js/site.js`.

## Enquiry emails (FormSubmit)
The form posts to formsubmit.co, which emails each enquiry to `info@portlanceexports.com` (the form's
`data-email`). The very first enquiry sends an "Activate Form" email to that inbox; click it once.
If FormSubmit is unreachable, the form opens the visitor's email app with the enquiry filled in.

## Images
All photos are from Unsplash, free to use commercially under the Unsplash License (no credit required):
- `pepper-hero.jpg`, `pepper-macro.jpg`: single black peppercorn by Nowbelov
- `pepper-leaf.jpg`: black peppercorns on a leaf by MRS Chimpanzeee
- `pepper-bowl.jpg`: black peppercorns in a wooden bowl by Bambang Nugroho
- `cardamom-hero.jpg`, `cardamom-dark.jpg`: cardamom on dark slate by Neil P-A
- `cardamom-pile.jpg`: pile of green cardamom by Mo Farhan Badar
- `cardamom-hand.jpg`: cardamom in a hand by SYAMKUMAR S

Swap in your own product photos any time by replacing these files (same names).

## Before going live
Add a phone / WhatsApp number and an address to the footer and contact page if you want them shown.

## Preview locally
`python3 -m http.server 8000` in this folder, then open http://localhost:8000
