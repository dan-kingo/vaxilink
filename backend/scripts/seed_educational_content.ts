/**
 * Seed script: Educational content with image media
 *
 * Run: npx tsx scripts/seed_educational_content.ts
 *
 * Generates placeholder images and inserts educational content
 * records for all five categories: Vaccines, Child Health,
 * Nutrition, Myth Busting, Parenting.
 */

import { getSupabaseClient } from "../src/database/index.js";
import config from "../src/config/index.js";
import axios from "axios";
import { deflateSync, crc32 } from "zlib";

const supabase = getSupabaseClient();
const EDU_BUCKET = "educational-media";

interface ContentDef {
  title: string;
  slug: string;
  body: string;
  category: string;
  audience: "caregiver" | "hew" | "admin" | "all";
  imageColor: [number, number, number]; // RGB
}

const CONTENT: ContentDef[] = [
  // ── Vaccines (#2563eb) ──
  {
    title: "Understanding Childhood Vaccines",
    slug: "understanding-childhood-vaccines",
    category: "Vaccines",
    audience: "all",
    imageColor: [37, 99, 235],
    body: "Vaccines are one of the most effective ways to protect children from serious diseases. They work by training the immune system to recognize and fight harmful germs. When a child receives a vaccine, their body produces antibodies that provide immunity without causing the disease itself. The Ethiopian Expanded Programme on Immunization provides free vaccines for all children under one year of age, covering diseases such as tuberculosis, polio, diphtheria, tetanus, whooping cough, hepatitis B, pneumonia, rotavirus, measles, and yellow fever. Following the complete vaccination schedule ensures your child is protected at every stage of their early development.",
  },
  {
    title: "The Ethiopian Vaccination Schedule",
    slug: "ethiopian-vaccination-schedule",
    category: "Vaccines",
    audience: "caregiver",
    imageColor: [37, 99, 235],
    body: "Ethiopia follows a standard immunisation schedule designed to protect children from birth through 15 months. At birth, children receive BCG and OPV 0 vaccines. At 6 weeks, they receive Pentavalent 1, PCV 1, OPV 1, and Rotavirus 1. At 10 weeks, Pentavalent 2, PCV 2, OPV 2, and Rotavirus 2 are given. At 14 weeks, Pentavalent 3, PCV 3, OPV 3, and IPV are administered. At 9 months, children receive Measles 1 and Yellow Fever vaccines. The final dose, Measles 2, is given at 15 months. It is important to keep your child's vaccination card safe and bring it to every appointment so health workers can track their progress.",
  },
  {
    title: "Why Vaccination Coverage Matters",
    slug: "vaccination-coverage-importance",
    category: "Vaccines",
    audience: "all",
    imageColor: [37, 99, 235],
    body: "Vaccination coverage refers to the percentage of children in a community who have received recommended vaccines. High coverage rates are essential for herd immunity, which protects even those who cannot be vaccinated due to medical reasons. When coverage drops, diseases like measles and polio can quickly return. In Ethiopia, health extension workers play a vital role in reaching zero-dose children — those who have not received any vaccines. By ensuring every child is vaccinated, we can eliminate preventable diseases and give every child a healthy start in life. Community awareness and caregiver cooperation are key to achieving universal immunisation coverage.",
  },

  // ── Child Health (#059669) ──
  {
    title: "Recognising Signs of Illness in Infants",
    slug: "recognising-illness-signs-infants",
    category: "Child Health",
    audience: "caregiver",
    imageColor: [5, 150, 105],
    body: "Infants cannot tell us when they feel unwell, so it is important to watch for warning signs. Danger signs include fever above 38°C, difficulty breathing, unusual sleepiness or difficulty waking, refusal to feed, vomiting everything, convulsions or fits, and signs of dehydration such as dry mouth or sunken eyes. If your infant shows any of these signs, seek medical attention immediately. Simple actions like washing your hands before handling your baby, keeping their sleeping area clean, and ensuring they receive all scheduled vaccines can prevent many common illnesses. Trust your instincts as a caregiver — if something feels wrong, do not wait to get help.",
  },
  {
    title: "Growth Monitoring for Healthy Development",
    slug: "growth-monitoring-development",
    category: "Child Health",
    audience: "caregiver",
    imageColor: [5, 150, 105],
    body: "Regular growth monitoring helps track your child's physical development and catch potential health problems early. Health extension workers measure your child's weight, height, and mid-upper arm circumference at each visit. These measurements are plotted on a growth chart to show whether your child is growing at a healthy rate. Weight gain is especially important in the first two years of life. If growth slows or stops, it may indicate malnutrition or an underlying illness. Always bring your child to their scheduled growth monitoring appointments and ask the health worker about any concerns. A healthy child grows steadily and reaches developmental milestones on time.",
  },
  {
    title: "Preventing Common Childhood Illnesses",
    slug: "preventing-childhood-illnesses",
    category: "Child Health",
    audience: "all",
    imageColor: [5, 150, 105],
    body: "Many common childhood illnesses can be prevented through simple hygiene practices and timely vaccination. Diarrhoeal diseases are a leading cause of illness in young children and can be prevented by exclusive breastfeeding for the first six months, safe drinking water, handwashing with soap, and proper food hygiene. Respiratory infections can be reduced by avoiding indoor smoke, keeping children warm, and ensuring good ventilation. Malaria prevention includes sleeping under insecticide-treated bed nets. Vaccination remains the most powerful tool against vaccine-preventable diseases. Teach children to wash their hands before eating and after using the latrine to build lifelong healthy habits.",
  },

  // ── Nutrition (#d97706) ──
  {
    title: "Exclusive Breastfeeding for the First Six Months",
    slug: "exclusive-breastfeeding-six-months",
    category: "Nutrition",
    audience: "caregiver",
    imageColor: [217, 119, 6],
    body: "Exclusive breastfeeding means giving your infant only breast milk for the first six months of life, with no water, other liquids, or solid foods. Breast milk contains all the nutrients, vitamins, and antibodies your baby needs to grow healthy and fight infections. It is safe, clean, and always available. Babies who are exclusively breastfed have a lower risk of diarrhoea, pneumonia, and other common childhood illnesses. Breastfeeding also strengthens the bond between mother and child. After six months, continue breastfeeding while introducing appropriate complementary foods. Breastfeeding can continue up to two years or beyond alongside family foods.",
  },
  {
    title: "Introducing Complementary Foods",
    slug: "introducing-complementary-foods",
    category: "Nutrition",
    audience: "caregiver",
    imageColor: [217, 119, 6],
    body: "At six months, breast milk alone is no longer enough to meet your child's nutritional needs. Complementary foods should be introduced gradually while continuing breastfeeding. Start with soft, mashed foods like porridge made from enriched flour, mashed fruits such as banana and avocado, and well-cooked vegetables. Foods should be rich in iron, protein, and vitamins. Gradually increase variety, texture, and quantity as your child grows. Feed your child small amounts frequently — 2 to 3 meals per day at 6-8 months, increasing to 3 to 4 meals by 12 months. Avoid adding salt, sugar, or spices to your child's food. Cleanliness during preparation is essential to prevent illness.",
  },
  {
    title: "Nutrient-Rich Foods for Growing Children",
    slug: "nutrient-rich-foods-children",
    category: "Nutrition",
    audience: "all",
    imageColor: [217, 119, 6],
    body: "Young children need a variety of nutrient-rich foods for proper growth and development. Key nutrients include protein from eggs, beans, lentils, meat, and fish; iron from dark leafy greens, meat, and fortified foods; vitamin A from orange-fleshed sweet potatoes, carrots, mangoes, and liver; and zinc from meat, fish, and legumes. Vitamin-rich fruits and vegetables should be included in every meal where possible. Eggs are an excellent source of high-quality protein and can be introduced after six months. Locally available and affordable foods can provide all the nutrients your child needs when combined thoughtfully. A diverse diet leads to better health outcomes and supports brain development.",
  },

  // ── Myth Busting (#7c3aed) ──
  {
    title: "Debunking Vaccine Safety Myths",
    slug: "debunking-vaccine-safety-myths",
    category: "Myth Busting",
    audience: "all",
    imageColor: [124, 58, 237],
    body: "There are many myths about vaccine safety that discourage caregivers from immunising their children. One common myth is that vaccines cause autism — this has been thoroughly studied and debunked by decades of research involving millions of children worldwide. Another myth is that vaccines overload or weaken the immune system. In reality, vaccines contain only a tiny fraction of the antigens that children encounter naturally every day. Some believe that natural infection provides better immunity, but natural infection can cause severe complications and even death. Vaccines are rigorously tested for safety before approval and are continuously monitored. The benefits of vaccination far outweigh the minimal risks.",
  },
  {
    title: "Common Misconceptions About Childhood Nutrition",
    slug: "childhood-nutrition-misconceptions",
    category: "Myth Busting",
    audience: "caregiver",
    imageColor: [124, 58, 237],
    body: "Several misconceptions about child nutrition can prevent children from getting the nutrients they need. One common belief is that babies need water or gripe water in addition to breast milk during the first six months. In fact, breast milk contains all the fluid a baby needs and giving water can expose them to infections and reduce their appetite for breast milk. Another misconception is that eggs should not be given to young children because they cause allergies. Research shows that introducing eggs early can actually help prevent allergies. Some believe that expensive fortified foods are necessary for good nutrition, but locally available foods like lentils, eggs, and leafy greens are just as effective when prepared properly.",
  },
  {
    title: "Addressing Fears About Vaccination Pain",
    slug: "vaccination-pain-fears",
    category: "Myth Busting",
    audience: "caregiver",
    imageColor: [124, 58, 237],
    body: "Many caregivers worry that vaccination will cause their child pain or distress. While it is true that injections cause brief discomfort, the pain is temporary and far less significant than the suffering caused by the diseases vaccines prevent. There are simple ways to comfort your child during vaccination: breastfeeding during or immediately after the injection, holding your child close, speaking in a soothing voice, and distracting them with a toy or song. After vaccination, a child may be fussy or have a mild fever for a day or two. This is a normal sign that the immune system is responding. Paracetamol can help if your child is uncomfortable. Do not let fear of temporary pain prevent your child from receiving life-saving protection.",
  },
  {
    title: "Facts About HIV and Breastfeeding",
    slug: "hiv-breastfeeding-facts",
    category: "Myth Busting",
    audience: "caregiver",
    imageColor: [124, 58, 237],
    body: "There is significant misinformation about breastfeeding for mothers living with HIV. With proper antiretroviral therapy, the risk of transmitting HIV through breastfeeding is very low — less than 1 percent. The World Health Organization recommends that mothers living with HIV breastfeed exclusively for the first six months and continue breastfeeding while on ART, as the benefits of breastfeeding generally outweigh the risks in settings where infectious diseases and malnutrition are common. Mothers should consult their healthcare provider for personalised guidance based on their viral load and treatment status. Never stop taking ART without medical advice, and continue regular follow-up visits to monitor both maternal and child health.",
  },

  // ── Parenting (#0891b2) ──
  {
    title: "Building Strong Bonds With Your Baby",
    slug: "building-strong-bonds-baby",
    category: "Parenting",
    audience: "caregiver",
    imageColor: [8, 145, 178],
    body: "The bond between a caregiver and baby is the foundation of healthy social and emotional development. Responding to your baby's cries, holding them close, making eye contact, and talking or singing to them all strengthen this bond. Skin-to-skin contact immediately after birth and during breastfeeding helps regulate your baby's temperature, heart rate, and breathing. Play is also important — even simple activities like smiling, making faces, and gentle tickling help your baby learn about the world. Spending quality time with your child builds trust and security, which leads to better emotional regulation, higher self-esteem, and stronger relationships later in life. You cannot spoil a baby by responding to their needs.",
  },
  {
    title: "Positive Discipline for Toddlers",
    slug: "positive-discipline-toddlers",
    category: "Parenting",
    audience: "caregiver",
    imageColor: [8, 145, 178],
    body: "Toddlers are naturally curious and testing boundaries is part of their development. Positive discipline focuses on teaching rather than punishing. Set clear, simple rules and explain them calmly. Use redirection — if your child is doing something unsafe, guide them toward an acceptable activity. Praise good behaviour with specific words like 'I like how you shared your toy.' Avoid physical punishment, which teaches children that hitting is acceptable and can harm their emotional development. Instead, use natural consequences and time-outs sparingly. Consistency is key: both parents and all caregivers should follow the same rules. Remember that toddlers are learning to manage big emotions — your patience teaches them how to be patient too.",
  },
  {
    title: "Creating a Safe Home Environment",
    slug: "creating-safe-home-environment",
    category: "Parenting",
    audience: "caregiver",
    imageColor: [8, 145, 178],
    body: "A safe home environment is essential for preventing childhood injuries, which are a leading cause of death and disability in children under five. Store medicines, cleaning products, and pesticides out of reach or in locked cabinets. Keep sharp objects like knives and scissors away from children. Cover electrical sockets and secure heavy furniture to walls to prevent tipping. Never leave young children unattended near water, including buckets, basins, or wells. Install barriers at the top and bottom of stairs if possible. Keep the floor clear of small objects that could cause choking. Cooking areas should be off-limits to toddlers, and pot handles should be turned inward to prevent burns. Prevention is always better than treatment.",
  },
  {
    title: "Supporting Your Child's Early Learning",
    slug: "supporting-early-learning",
    category: "Parenting",
    audience: "caregiver",
    imageColor: [8, 145, 178],
    body: "A child's brain develops most rapidly in the first three years of life, making early childhood a critical time for learning. You do not need expensive toys or materials to support your child's development. Simple activities like talking to your child about what you are doing, naming objects, telling stories, and singing songs all build vocabulary and cognitive skills. Reading together, even with simple picture books, is one of the most effective ways to support literacy. Encourage exploration and curiosity by allowing safe opportunities to touch, taste, and see new things. Count objects during daily activities to introduce numbers. Every interaction is a learning opportunity, and your involvement is the most important factor in your child's educational journey.",
  },
];

function createPNG(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number,
): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts: Buffer[] = [signature];

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type (RGB)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  parts.push(createChunk("IHDR", ihdrData));

  // Pixel data (filter byte + RGB per pixel)
  const rawData = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 3);
    rawData[rowOffset] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const px = rowOffset + 1 + x * 3;
      rawData[px] = Math.max(0, Math.min(255, r + (x * 40) % 30 - 15));
      rawData[px + 1] = Math.max(0, Math.min(255, g + (y * 30) % 25 - 12));
      rawData[px + 2] = Math.max(0, Math.min(255, b + (x + y) * 8 % 20 - 10));
    }
  }

  const compressed = deflateSync(rawData);
  parts.push(createChunk("IDAT", compressed));
  parts.push(createChunk("IEND", Buffer.alloc(0)));

  return Buffer.concat(parts);
}

function createChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBytes = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([length, typeBytes, data, crcBuf]);
}

async function main() {
  console.log("Seeding educational content with images...\n");

  let created = 0;
  let skipped = 0;

  for (const item of CONTENT) {
    const { data: existing } = await supabase
      .from("educational_content")
      .select("id")
      .eq("slug", item.slug)
      .maybeSingle();

    if (existing) {
      console.log(`  [SKIP] "${item.title}" — already exists (id=${existing.id})`);
      skipped++;
      continue;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("educational_content")
      .insert({
        title: item.title,
        slug: item.slug,
        body: item.body,
        category: item.category,
        audience: item.audience,
        is_published: true,
        published_at: new Date().toISOString(),
      })
      .select("id, slug")
      .single();

    if (insertError) {
      console.error(`  [FAIL] "${item.title}": ${insertError.message}`);
      continue;
    }

    const contentId = inserted.id;
    console.log(`  Created content "${item.title}" (id=${contentId})`);

    // Generate and upload image
    const [r, g, b] = item.imageColor;
    const pngBuffer = createPNG(800, 450, r, g, b);
    const filePath = `${contentId}/${Date.now()}.png`;
    const url = `${config.supabaseUrl}/storage/v1/object/${EDU_BUCKET}/${filePath}`;

    let uploadResponse;
    try {
      uploadResponse = await axios.put(url, pngBuffer, {
        headers: {
          Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
          "Content-Type": "image/png",
          "x-upsert": "true",
        },
        validateStatus: () => true,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      console.error(`  [FAIL] Image upload for "${item.title}": ${msg}`);
      continue;
    }

    if (uploadResponse.status >= 400) {
      console.error(
        `  [FAIL] Image upload for "${item.title}": ${(uploadResponse.data as Record<string, unknown>)?.message ?? `HTTP ${uploadResponse.status}`}`,
      );
      continue;
    }

    const mediaUrl = `${config.supabaseUrl}/storage/v1/object/public/${EDU_BUCKET}/${filePath}`;
    const { error: updateError } = await supabase
      .from("educational_content")
      .update({
        media_type: "image",
        media_url: mediaUrl,
      })
      .eq("id", contentId);

    if (updateError) {
      console.error(`  [FAIL] Media update for "${item.title}": ${updateError.message}`);
    } else {
      console.log(`  [OK]  Image uploaded & linked for "${item.title}"`);
    }

    created++;
  }

  console.log(`\nDone! Created ${created} new items, skipped ${skipped} existing.`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
