// backend/scripts/add-weight-volume-fields.ts
/**
 * Script to add Weight and Volume variant fields to ProductFieldSettings
 * Run with: npx ts-node scripts/add-weight-volume-fields.ts
 * 
 * NOTE: This script is optional if you've already initialized default fields.
 * Weight and Volume are now included in the default field initialization.
 * Only run this if you need to add them to an existing database.
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import ProductFieldSettings from "../src/models/ProductFieldSettings";

// Load environment variables
dotenv.config();

const weightField = {
  fieldKey: "weight",
  fieldName: "Weight",
  fieldType: "multiselect",
  isRequired: false,
  isEnabled: false, // Admin needs to enable it
  allowMultiple: true,
  options: [
    { value: "50g", label: "50 grams", isActive: true, order: 0 },
    { value: "100g", label: "100 grams", isActive: true, order: 1 },
    { value: "250g", label: "250 grams", isActive: true, order: 2 },
    { value: "500g", label: "500 grams", isActive: true, order: 3 },
    { value: "1kg", label: "1 Kilogram", isActive: true, order: 4 },
    { value: "2kg", label: "2 Kilograms", isActive: true, order: 5 },
    { value: "5kg", label: "5 Kilograms", isActive: true, order: 6 },
    { value: "1lb", label: "1 Pound", isActive: true, order: 7 },
    { value: "2lb", label: "2 Pounds", isActive: true, order: 8 },
    { value: "5lb", label: "5 Pounds", isActive: true, order: 9 },
  ],
  placeholder: "Select weight",
  helpText: "Choose the weight variation for this product",
  order: 13.5, // Place in attributes section
};

const volumeField = {
  fieldKey: "volume",
  fieldName: "Volume",
  fieldType: "multiselect",
  isRequired: false,
  isEnabled: false, // Admin needs to enable it
  allowMultiple: true,
  options: [
    { value: "50ml", label: "50 ml", isActive: true, order: 0 },
    { value: "100ml", label: "100 ml", isActive: true, order: 1 },
    { value: "250ml", label: "250 ml", isActive: true, order: 2 },
    { value: "500ml", label: "500 ml", isActive: true, order: 3 },
    { value: "750ml", label: "750 ml", isActive: true, order: 4 },
    { value: "1l", label: "1 Liter", isActive: true, order: 5 },
    { value: "2l", label: "2 Liters", isActive: true, order: 6 },
    { value: "5l", label: "5 Liters", isActive: true, order: 7 },
    { value: "8oz", label: "8 oz", isActive: true, order: 8 },
    { value: "16oz", label: "16 oz", isActive: true, order: 9 },
    { value: "32oz", label: "32 oz", isActive: true, order: 10 },
  ],
  placeholder: "Select volume",
  helpText: "Choose the volume variation for this product",
  order: 13.6, // Place in attributes section
};

async function addWeightAndVolumeFields() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Connected to MongoDB\n");

    // Check if weight field already exists
    const existingWeight = await ProductFieldSettings.findOne({
      fieldKey: "weight",
    });

    if (existingWeight) {
      console.log("⚠️  Weight field already exists. Skipping weight field creation.");
    } else {
      await ProductFieldSettings.create(weightField);
      console.log("✅ Weight field created successfully!");
      console.log("   - Field Key: weight");
      console.log("   - Type: select");
      console.log(`   - Options: ${weightField.options.length} weight options`);
      console.log("   - Status: Disabled (enable in admin settings)\n");
    }

    // Check if volume field already exists
    const existingVolume = await ProductFieldSettings.findOne({
      fieldKey: "volume",
    });

    if (existingVolume) {
      console.log("⚠️  Volume field already exists. Skipping volume field creation.");
    } else {
      await ProductFieldSettings.create(volumeField);
      console.log("✅ Volume field created successfully!");
      console.log("   - Field Key: volume");
      console.log("   - Type: select");
      console.log(`   - Options: ${volumeField.options.length} volume options`);
      console.log("   - Status: Disabled (enable in admin settings)\n");
    }

    console.log("📋 Summary:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("✅ Weight and Volume fields are ready!");
    console.log("");
    console.log("Next Steps:");
    console.log("1. Go to Admin Panel → Settings → Product Fields");
    console.log("2. Find 'Weight' and 'Volume' in the Attributes section");
    console.log("3. Toggle them to 'Enabled'");
    console.log("4. Customize the options if needed");
    console.log("5. Save changes");
    console.log("6. Use them when creating product variants!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error adding weight and volume fields:", error);
    process.exit(1);
  }
}

// Run the script
addWeightAndVolumeFields();

