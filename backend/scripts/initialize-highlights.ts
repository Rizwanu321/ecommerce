// backend/scripts/initialize-highlights.ts
import mongoose from "mongoose";
import dotenv from "dotenv";
import CategoryHighlights from "../src/models/CategoryHighlights";
import Category from "../src/models/Category";

dotenv.config();

const sampleHighlights = [
  {
    categoryKey: "Clothing & Fashion", // Will match by category name
    highlightKeys: [
      {
        key: "fit",
        label: "Fit",
        fieldType: "select",
        options: [
          { value: "straight_fit", label: "Straight Fit", order: 0, isActive: true },
          { value: "slim_fit", label: "Slim Fit", order: 1, isActive: true },
          { value: "regular_fit", label: "Regular Fit", order: 2, isActive: true },
          { value: "oversized_fit", label: "Oversized Fit", order: 3, isActive: true },
          { value: "relaxed_fit", label: "Relaxed Fit", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 0,
        isActive: true,
      },
      {
        key: "fabric",
        label: "Fabric",
        fieldType: "select",
        options: [
          { value: "cotton", label: "Cotton", order: 0, isActive: true },
          { value: "polyester", label: "Polyester", order: 1, isActive: true },
          { value: "cotton_poly_terry", label: "Cotton Poly Terry", order: 2, isActive: true },
          { value: "240_gsm", label: "240 GSM", order: 3, isActive: true },
          { value: "cotton_blend", label: "Cotton Blend", order: 4, isActive: true },
          { value: "linen", label: "Linen", order: 5, isActive: true },
          { value: "denim", label: "Denim", order: 6, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 1,
        isActive: true,
      },
      {
        key: "pattern",
        label: "Pattern",
        fieldType: "select",
        options: [
          { value: "solid", label: "Solid", order: 0, isActive: true },
          { value: "graphic_print", label: "Graphic Print", order: 1, isActive: true },
          { value: "striped", label: "Striped", order: 2, isActive: true },
          { value: "checkered", label: "Checkered", order: 3, isActive: true },
          { value: "floral", label: "Floral", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 2,
        isActive: true,
      },
      {
        key: "waist_rise",
        label: "Waist Rise",
        fieldType: "select",
        options: [
          { value: "mid_rise", label: "Mid-Rise", order: 0, isActive: true },
          { value: "high_rise", label: "High-Rise", order: 1, isActive: true },
          { value: "low_rise", label: "Low-Rise", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 3,
        isActive: true,
      },
      {
        key: "length",
        label: "Length",
        fieldType: "select",
        options: [
          { value: "ankle_length", label: "Ankle Length", order: 0, isActive: true },
          { value: "regular", label: "Regular", order: 1, isActive: true },
          { value: "short", label: "Short", order: 2, isActive: true },
          { value: "long", label: "Long", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 4,
        isActive: true,
      },
      {
        key: "sleeve",
        label: "Sleeve",
        fieldType: "select",
        options: [
          { value: "regular_sleeve", label: "Regular Sleeve", order: 0, isActive: true },
          { value: "short_sleeve", label: "Short Sleeve", order: 1, isActive: true },
          { value: "long_sleeve", label: "Long Sleeve", order: 2, isActive: true },
          { value: "sleeveless", label: "Sleeveless", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 5,
        isActive: true,
      },
      {
        key: "neck",
        label: "Neck",
        fieldType: "select",
        options: [
          { value: "round_neck", label: "Round Neck", order: 0, isActive: true },
          { value: "v_neck", label: "V-Neck", order: 1, isActive: true },
          { value: "collar", label: "Collar", order: 2, isActive: true },
          { value: "polo", label: "Polo", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 6,
        isActive: true,
      },
      {
        key: "waistband",
        label: "Waistband",
        fieldType: "select",
        options: [
          { value: "elasticated", label: "Elasticated", order: 0, isActive: true },
          { value: "button_zipper", label: "Button & Zipper", order: 1, isActive: true },
          { value: "drawstring", label: "Drawstring", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 7,
        isActive: true,
      },
    ],
  },
  {
    categoryKey: "Electronics",
    highlightKeys: [
      {
        key: "brand",
        label: "Brand",
        fieldType: "select",
        options: [
          { value: "samsung", label: "Samsung", order: 0, isActive: true },
          { value: "apple", label: "Apple", order: 1, isActive: true },
          { value: "sony", label: "Sony", order: 2, isActive: true },
          { value: "lg", label: "LG", order: 3, isActive: true },
          { value: "dell", label: "Dell", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: true,
        order: 0,
        isActive: true,
      },
      {
        key: "screen_size",
        label: "Screen Size",
        fieldType: "select",
        options: [
          { value: "43_inch", label: '43"', order: 0, isActive: true },
          { value: "55_inch", label: '55"', order: 1, isActive: true },
          { value: "65_inch", label: '65"', order: 2, isActive: true },
          { value: "75_inch", label: '75"', order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: true,
        order: 1,
        isActive: true,
      },
      {
        key: "resolution",
        label: "Resolution",
        fieldType: "select",
        options: [
          { value: "hd", label: "HD (1280x720)", order: 0, isActive: true },
          { value: "full_hd", label: "Full HD (1920x1080)", order: 1, isActive: true },
          { value: "4k", label: "4K Ultra HD", order: 2, isActive: true },
          { value: "8k", label: "8K", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 2,
        isActive: true,
      },
      {
        key: "connectivity",
        label: "Connectivity",
        fieldType: "multiselect",
        options: [
          { value: "wifi", label: "WiFi", order: 0, isActive: true },
          { value: "bluetooth", label: "Bluetooth", order: 1, isActive: true },
          { value: "hdmi", label: "HDMI", order: 2, isActive: true },
          { value: "usb", label: "USB", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 3,
        isActive: true,
      },
    ],
  },
  {
    categoryKey: "Footwears",
    highlightKeys: [
      {
        key: "style",
        label: "Style",
        fieldType: "select",
        options: [
          { value: "casual", label: "Casual", order: 0, isActive: true },
          { value: "formal", label: "Formal", order: 1, isActive: true },
          { value: "sports", label: "Sports", order: 2, isActive: true },
          { value: "sandals", label: "Sandals", order: 3, isActive: true },
          { value: "boots", label: "Boots", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 0,
        isActive: true,
      },
      {
        key: "material",
        label: "Material",
        fieldType: "select",
        options: [
          { value: "leather", label: "Leather", order: 0, isActive: true },
          { value: "synthetic", label: "Synthetic", order: 1, isActive: true },
          { value: "canvas", label: "Canvas", order: 2, isActive: true },
          { value: "mesh", label: "Mesh", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 1,
        isActive: true,
      },
      {
        key: "sole_material",
        label: "Sole Material",
        fieldType: "select",
        options: [
          { value: "rubber", label: "Rubber", order: 0, isActive: true },
          { value: "eva", label: "EVA", order: 1, isActive: true },
          { value: "pu", label: "PU (Polyurethane)", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 2,
        isActive: true,
      },
      {
        key: "closure",
        label: "Closure",
        fieldType: "select",
        options: [
          { value: "lace_up", label: "Lace-Up", order: 0, isActive: true },
          { value: "slip_on", label: "Slip-On", order: 1, isActive: true },
          { value: "velcro", label: "Velcro", order: 2, isActive: true },
          { value: "buckle", label: "Buckle", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 3,
        isActive: true,
      },
    ],
  },
  {
    categoryKey: "Jewelry & Watches",
    highlightKeys: [
      {
        key: "material",
        label: "Material",
        fieldType: "select",
        options: [
          { value: "gold", label: "Gold", order: 0, isActive: true },
          { value: "silver", label: "Silver", order: 1, isActive: true },
          { value: "platinum", label: "Platinum", order: 2, isActive: true },
          { value: "stainless_steel", label: "Stainless Steel", order: 3, isActive: true },
          { value: "alloy", label: "Alloy", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 0,
        isActive: true,
      },
      {
        key: "plating",
        label: "Plating",
        fieldType: "select",
        options: [
          { value: "gold_plated", label: "Gold Plated", order: 0, isActive: true },
          { value: "rose_gold", label: "Rose Gold", order: 1, isActive: true },
          { value: "silver_plated", label: "Silver Plated", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 1,
        isActive: true,
      },
      {
        key: "stone_type",
        label: "Stone Type",
        fieldType: "multiselect",
        options: [
          { value: "diamond", label: "Diamond", order: 0, isActive: true },
          { value: "ruby", label: "Ruby", order: 1, isActive: true },
          { value: "sapphire", label: "Sapphire", order: 2, isActive: true },
          { value: "emerald", label: "Emerald", order: 3, isActive: true },
          { value: "pearl", label: "Pearl", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 2,
        isActive: true,
      },
      {
        key: "occasion",
        label: "Occasion",
        fieldType: "multiselect",
        options: [
          { value: "casual", label: "Casual", order: 0, isActive: true },
          { value: "formal", label: "Formal", order: 1, isActive: true },
          { value: "party", label: "Party", order: 2, isActive: true },
          { value: "wedding", label: "Wedding", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 3,
        isActive: true,
      },
    ],
  },
  {
    categoryKey: "Beauty & Personal Care",
    highlightKeys: [
      {
        key: "author",
        label: "Author",
        fieldType: "text",
        options: [],
        isRequired: true,
        allowCustomValue: true,
        order: 0,
        isActive: true,
      },
      {
        key: "publisher",
        label: "Publisher",
        fieldType: "text",
        options: [],
        isRequired: false,
        allowCustomValue: true,
        order: 1,
        isActive: true,
      },
      {
        key: "isbn",
        label: "ISBN",
        fieldType: "text",
        options: [],
        isRequired: false,
        allowCustomValue: true,
        order: 2,
        isActive: true,
      },
      {
        key: "language",
        label: "Language",
        fieldType: "select",
        options: [
          { value: "english", label: "English", order: 0, isActive: true },
          { value: "spanish", label: "Spanish", order: 1, isActive: true },
          { value: "french", label: "French", order: 2, isActive: true },
          { value: "german", label: "German", order: 3, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: true,
        order: 3,
        isActive: true,
      },
      {
        key: "binding",
        label: "Binding",
        fieldType: "select",
        options: [
          { value: "hardcover", label: "Hardcover", order: 0, isActive: true },
          { value: "paperback", label: "Paperback", order: 1, isActive: true },
          { value: "ebook", label: "E-Book", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 4,
        isActive: true,
      },
    ],
  },
  {
    categoryKey: "Beauty & Personal Care",
    highlightKeys: [
      {
        key: "skin_type",
        label: "Skin Type",
        fieldType: "multiselect",
        options: [
          { value: "normal", label: "Normal", order: 0, isActive: true },
          { value: "dry", label: "Dry", order: 1, isActive: true },
          { value: "oily", label: "Oily", order: 2, isActive: true },
          { value: "combination", label: "Combination", order: 3, isActive: true },
          { value: "sensitive", label: "Sensitive", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 0,
        isActive: true,
      },
      {
        key: "formulation",
        label: "Formulation",
        fieldType: "select",
        options: [
          { value: "cream", label: "Cream", order: 0, isActive: true },
          { value: "gel", label: "Gel", order: 1, isActive: true },
          { value: "liquid", label: "Liquid", order: 2, isActive: true },
          { value: "powder", label: "Powder", order: 3, isActive: true },
          { value: "serum", label: "Serum", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 1,
        isActive: true,
      },
      {
        key: "concerns",
        label: "Concerns",
        fieldType: "multiselect",
        options: [
          { value: "anti_aging", label: "Anti-Aging", order: 0, isActive: true },
          { value: "acne", label: "Acne", order: 1, isActive: true },
          { value: "dark_spots", label: "Dark Spots", order: 2, isActive: true },
          { value: "hydration", label: "Hydration", order: 3, isActive: true },
          { value: "brightening", label: "Brightening", order: 4, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 2,
        isActive: true,
      },
      {
        key: "spf",
        label: "SPF",
        fieldType: "select",
        options: [
          { value: "spf_15", label: "SPF 15", order: 0, isActive: true },
          { value: "spf_30", label: "SPF 30", order: 1, isActive: true },
          { value: "spf_50", label: "SPF 50+", order: 2, isActive: true },
        ],
        isRequired: false,
        allowCustomValue: false,
        order: 3,
        isActive: true,
      },
    ],
  },
];

const initializeHighlights = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Connected to MongoDB");

    console.log("\n🎯 Initializing Category Highlights...\n");

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const config of sampleHighlights) {
      // Find category by name (case-insensitive)
      const category = await Category.findOne({
        name: new RegExp(`^${config.categoryKey}$`, "i"),
        isDeleted: false,
      });

      if (!category) {
        console.log(`⚠️  Category "${config.categoryKey}" not found - skipping`);
        skipped++;
        continue;
      }

      // Check if highlights already exist for this category
      const existing = await CategoryHighlights.findOne({
        category: category._id,
      });

      if (existing) {
        console.log(`✓ Highlights already exist for "${category.name}" - updating`);
        existing.categoryName = category.name;
        existing.highlightKeys = config.highlightKeys as any;
        existing.isActive = true;
        await existing.save();
        updated++;
      } else {
        console.log(`+ Creating highlights for "${category.name}"`);
        await CategoryHighlights.create({
          category: category._id,
          categoryName: category.name,
          highlightKeys: config.highlightKeys,
          isActive: true,
        });
        created++;
      }

      console.log(`  └─ Added ${config.highlightKeys.length} highlight keys\n`);
    }

    console.log("\n✅ Initialization Complete!");
    console.log(`   Created: ${created}`);
    console.log(`   Updated: ${updated}`);
    console.log(`   Skipped: ${skipped}`);
    console.log(`   Total: ${created + updated}\n`);

    // Show summary
    const allHighlights = await CategoryHighlights.find({}).populate(
      "category",
      "name"
    );
    console.log("📋 Current Highlights in Database:");
    allHighlights.forEach((h) => {
      console.log(`   - ${h.categoryName}: ${h.highlightKeys.length} keys`);
    });

    await mongoose.connection.close();
    console.log("\n✓ Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error initializing highlights:", error);
    process.exit(1);
  }
};

initializeHighlights();

