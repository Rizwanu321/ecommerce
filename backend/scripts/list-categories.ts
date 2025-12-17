// backend/scripts/list-categories.ts
import mongoose from "mongoose";
import dotenv from "dotenv";
import Category from "../src/models/Category";

dotenv.config();

const listCategories = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Connected to MongoDB\n");

    const categories = await Category.find({ isDeleted: false });
    
    console.log("📋 Your Categories:\n");
    console.log("Main Categories:");
    categories.forEach((cat) => {
      console.log(`  - ${cat.name} (ID: ${cat._id})`);
      if (cat.subcategories && cat.subcategories.length > 0) {
        console.log("    Subcategories:");
        cat.subcategories.forEach((sub: any) => {
          console.log(`      - ${sub.name} (ID: ${sub._id})`);
        });
      }
    });
    
    console.log(`\nTotal: ${categories.length} main categories\n`);
    console.log("💡 Copy these names to customize initialize-highlights.ts");
    console.log("   Change 'categoryKey' to match your category names (case-insensitive)\n");

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
};

listCategories();

