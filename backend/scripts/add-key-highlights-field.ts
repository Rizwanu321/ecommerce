// backend/scripts/add-key-highlights-field.ts
import mongoose from "mongoose";
import dotenv from "dotenv";
import ProductFieldSettings from "../src/models/ProductFieldSettings";

dotenv.config();

const addKeyHighlightsField = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Connected to MongoDB\n");

    // Check if field already exists
    const existing = await ProductFieldSettings.findOne({
      fieldKey: "keyhighlights",
    });

    if (existing) {
      console.log("✓ Key Highlights field already exists");
      console.log(`  Current status: ${existing.isEnabled ? "Enabled" : "Disabled"}\n`);
    } else {
      // Create the field
      await ProductFieldSettings.create({
        fieldKey: "keyhighlights",
        fieldName: "Key Highlights",
        fieldType: "highlights", // Special type
        isRequired: false,
        isEnabled: true, // Enabled by default
        allowMultiple: true,
        options: [],
        validation: {},
        placeholder: "Add category-specific product highlights",
        helpText:
          "Product highlights are category-specific attributes (like Fit, Fabric, Pattern for clothing) that help customers understand key features at a glance.",
        order: 50, // Place after basic fields
      });

      console.log("✅ Key Highlights field created successfully!\n");
    }

    // Show current field
    const field = await ProductFieldSettings.findOne({
      fieldKey: "keyhighlights",
    });
    
    console.log("📋 Key Highlights Field:");
    console.log(`   Field Key: ${field?.fieldKey}`);
    console.log(`   Field Name: ${field?.fieldName}`);
    console.log(`   Field Type: ${field?.fieldType}`);
    console.log(`   Enabled: ${field?.isEnabled ? "Yes ✓" : "No ✗"}`);
    console.log(`   Required: ${field?.isRequired ? "Yes" : "No"}`);
    console.log(`   Order: ${field?.order}\n`);

    console.log("💡 Next Steps:");
    console.log("   1. Go to Settings → Product Fields");
    console.log("   2. Find 'Key Highlights' field");
    console.log("   3. Toggle to enable/disable");
    console.log("   4. When enabled, it will appear in Add/Edit product pages\n");

    await mongoose.connection.close();
    console.log("✓ Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
};

addKeyHighlightsField();

