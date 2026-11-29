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
The form posts to formsubmit.co, which emails each enquiry to `mishalms596@gmail.com` (the form's
`data-email`). The very first enquiry sends an "Activate Form" email to that inbox; click it once.
If FormSubmit is unreachable, the form opens the visitor's email app with the enquiry filled in.

## Images
The spice images are cut out of Wikimedia Commons photographs (largest size available, sharpened)
and composited onto a dark slate:
- Cardamom: "A aesthetic Cardamom.JPG" by Thamizhpparithi Maari (CC BY-SA 3.0); "100 Cardamom pods.jpg" by Augustus Binu (CC BY-SA 3.0)
- Black pepper: "Black Pepper IMG 4866 - 02.jpg" by Hubertl (CC BY 4.0); "Piper nigrum Dried fruits… Penja Cameroun.jpg" by Didier Descouens (CC BY-SA 4.0)

The credit line in the footer must stay while these are used. Replacing them with your own product
photos (same file names in `img/`) removes that requirement and shows buyers your actual product.

## Floating cardamom
`img/cardamom-spin.webp` is a 60-frame turn of a 3D-modelled pod (10 × 6 sprite sheet). `js/site.js` moves it
from the hero to the right margin and steps through the frames as the page scrolls; it hides near the
footer and stays still for visitors who prefer reduced motion.

## Before going live
Add a phone / WhatsApp number and an address to the footer and contact page if you want them shown.

## Preview locally
`python3 -m http.server 8000` in this folder, then open http://localhost:8000
