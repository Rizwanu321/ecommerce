// frontend/lib/field-dependencies.ts
// Field dependency configuration

export interface FieldDependency {
  dependsOn: string; // The field key this field depends on
  type: "auto-enable" | "auto-disable"; // Type of dependency
  label: string; // Label to show in UI
}

export const fieldDependencies: Record<string, FieldDependency> = {
  // SKU depends on Stock
  sku: {
    dependsOn: "stock",
    type: "auto-enable",
    label: "Auto-enabled with Stock",
  },
  // Add more dependencies here as needed
  // Example:
  // compareprice: {
  //   dependsOn: "price",
  //   type: "auto-enable",
  //   label: "Auto-enabled with Price",
  // },
};

/**
 * Check if a field has dependencies
 */
export function hasFieldDependency(fieldKey: string): boolean {
  return fieldKey in fieldDependencies;
}

/**
 * Get dependency information for a field
 */
export function getFieldDependency(fieldKey: string): FieldDependency | null {
  return fieldDependencies[fieldKey] || null;
}

/**
 * Check if a field should be enabled based on dependencies
 * @param fieldKey - The field to check
 * @param enabledFields - Array of currently enabled field keys
 * @returns true if the field should be enabled
 */
export function shouldFieldBeEnabled(
  fieldKey: string,
  enabledFields: string[]
): boolean {
  const dependency = getFieldDependency(fieldKey);
  
  if (!dependency) {
    return true; // No dependency, field can be toggled freely
  }
  
  const dependencyFieldEnabled = enabledFields.includes(dependency.dependsOn);
  
  if (dependency.type === "auto-enable") {
    // Field should be enabled if dependency is enabled
    return dependencyFieldEnabled;
  }
  
  // Add more dependency types here if needed
  return true;
}

/**
 * Check if a field can be manually toggled
 * @param fieldKey - The field to check
 * @param enabledFields - Array of currently enabled field keys
 * @returns true if the field can be manually toggled
 */
export function canToggleField(
  fieldKey: string,
  enabledFields: string[]
): boolean {
  const dependency = getFieldDependency(fieldKey);
  
  if (!dependency) {
    return true; // No dependency, can be toggled
  }
  
  // If field has dependency, it cannot be manually toggled
  return false;
}

/**
 * Get all fields that depend on a given field
 * @param fieldKey - The field to check
 * @returns Array of dependent field keys
 */
export function getDependentFields(fieldKey: string): string[] {
  return Object.entries(fieldDependencies)
    .filter(([_, dep]) => dep.dependsOn === fieldKey)
    .map(([key, _]) => key);
}

/**
 * Apply dependencies to field selection
 * When a field is toggled, automatically enable/disable dependent fields
 */
export function applyDependencies(
  fieldKey: string,
  isEnabled: boolean,
  currentSelection: string[]
): string[] {
  let updatedSelection = [...currentSelection];
  
  if (isEnabled) {
    // Field is being enabled
    // Add field if not already in selection
    if (!updatedSelection.includes(fieldKey)) {
      updatedSelection.push(fieldKey);
    }
    
    // Auto-enable dependent fields
    const dependents = getDependentFields(fieldKey);
    dependents.forEach((depField) => {
      const dep = getFieldDependency(depField);
      if (dep?.type === "auto-enable" && !updatedSelection.includes(depField)) {
        updatedSelection.push(depField);
      }
    });
  } else {
    // Field is being disabled
    // Remove field from selection
    updatedSelection = updatedSelection.filter((f) => f !== fieldKey);
    
    // Auto-disable dependent fields
    const dependents = getDependentFields(fieldKey);
    dependents.forEach((depField) => {
      const dep = getFieldDependency(depField);
      if (dep?.type === "auto-enable") {
        updatedSelection = updatedSelection.filter((f) => f !== depField);
      }
    });
  }
  
  return updatedSelection;
}

