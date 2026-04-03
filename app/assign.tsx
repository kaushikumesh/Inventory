import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface Item {
  id: number;
  item_name: string;
  category: string;
  db_id?: number; // Original database ID
  stock_quantity?: number; // Available stock quantity
  has_stock?: boolean; // Whether item has stock
}

interface StockData {
  item_id: number;
  item_name: string;
  category: string;
  quantity: number;
}

interface SelectedItemWithQuantity {
  item_id: number;
  item_name: string;
  category: string;
  selected_quantity: number;
  available_quantity: number;
}

interface Category {
  id: number;
  name: string;
  items: Item[];
}

interface Location {
  id: number;
  location_name: string;
  location_type: string;
  db_id?: number; // Original database ID
}

export default function Assign() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const currentUser = params.user || params.name || "user1";
  
  // Parse user_id with better handling - handle array case
  let currentUserId: number | null = null;
  if (params.user_id) {
    let userIdValue = params.user_id;
    // If it's an array, take the first element
    if (Array.isArray(userIdValue)) {
      userIdValue = userIdValue[0];
    }
    const parsed = parseInt(userIdValue as string);
    currentUserId = isNaN(parsed) ? null : parsed;
  }
  
  // Parse location_id - handle both string and number and array
  let assignedLocationId: number | null = null;
  if (params.location_id) {
    let locIdValue = params.location_id;
    // If it's an array, take the first element
    if (Array.isArray(locIdValue)) {
      locIdValue = locIdValue[0];
    }
    const locId = typeof locIdValue === 'string' 
      ? parseInt(locIdValue) 
      : locIdValue;
    assignedLocationId = isNaN(locId) ? null : locId;
  }
  
  console.log("=== ASSIGN PAGE USER DEBUG ===");
  console.log("Current User Name:", currentUser);
  console.log("Current User ID (raw):", params.user_id);
  console.log("Current User ID (parsed):", currentUserId);
  console.log("Assigned Location ID (raw):", params.location_id);
  console.log("Assigned Location ID (parsed):", assignedLocationId);
  console.log("Params received:", params);
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [stockData, setStockData] = useState<StockData[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  // Form states - Updated for quantity selection per item
  const [selectedItemsWithQuantity, setSelectedItemsWithQuantity] = useState<SelectedItemWithQuantity[]>([]);
  const [selectedItems, setSelectedItems] = useState<number[]>([]); // Keep for compatibility
  const [selectedLocation, setSelectedLocation] = useState<number | null>(null);
  const [assignQuantity, setAssignQuantity] = useState<string>("1"); // Keep for compatibility
  
  // Accordion states - keeping for compatibility but not using expand/collapse
  const [expandedCategories, setExpandedCategories] = useState<number[]>([]);
  
  // Dropdown visibility states
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [showReturnDropdown, setShowReturnDropdown] = useState<string | null>(null); // Track which cart's return dropdown is open
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null);
  
  // Return selection states
  const [selectedReturnItems, setSelectedReturnItems] = useState<number[]>([]);
  const [returnQuantities, setReturnQuantities] = useState<Record<number, number>>({}); // Track quantity for each item
  const [expandedReturnCategories, setExpandedReturnCategories] = useState<string[]>([]);
  
  // Success state
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Cart states
  const [showCart, setShowCart] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [returnLoading, setReturnLoading] = useState<number | null>(null);

  // Sidebar states
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    fetchData();
    // Debug: Check what users are available
    debugAvailableUsers();
  }, []);

  // Auto-select user's assigned location when locations are loaded
  useEffect(() => {
    if (assignedLocationId && locations.length > 0) {
      console.log("Auto-selecting location:", assignedLocationId);
      setSelectedLocation(assignedLocationId);
    }
  }, [locations, assignedLocationId]);

  // Fetch assigned items when page loads
  useEffect(() => {
    if (currentUserId) {
      // Add a small delay to ensure data is loaded first
      setTimeout(() => {
        fetchAssignedItems(); // Load existing assigned items when user is available
      }, 500);
    }
  }, [currentUserId]);

  // Helper function to format dates safely
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'Just now';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Just now';
      }
      return date.toLocaleString();
    } catch (error) {
      return 'Just now';
    }
  };

  // Helper function to update stock from ledger balances
  const updateStockFromLedger = async () => {
    console.log("=== UPDATING STOCK FROM LEDGER BALANCES ===");
    try {
      const ledgerEntriesResponse = await fetch(API_ENDPOINTS.GET_ITEM_LEDGER);
      const ledgerEntries = await ledgerEntriesResponse.json();
      
      if (Array.isArray(ledgerEntries) && ledgerEntries.length > 0) {
        // Get the latest entry for each item (final balance)
        const itemBalances = new Map();
        ledgerEntries.forEach((entry: any) => {
          itemBalances.set(entry.item_id, entry.remaining_qty);
        });
        
        console.log("Final item balances:", Array.from(itemBalances.entries()));
        
        // Fetch all stock records to get their IDs
        const stockResponse = await fetch(API_ENDPOINTS.GET_STOCK);
        const stockData = await stockResponse.json();
        const stockRecords = stockData.stock || [];
        
        console.log("Stock records fetched:", stockRecords);
        
        // Update stock for each item
        for (const [itemId, finalBalance] of itemBalances.entries()) {
          // Find the stock record ID for this item
          const stockRecord = stockRecords.find((s: any) => s.item_id === itemId);
          
          if (stockRecord) {
            console.log(`Updating stock record ID ${stockRecord.id} for item ${itemId} to ${finalBalance}`);
            const stockUpdateResponse = await fetch(`${API_ENDPOINTS.UPDATE_STOCK}/${stockRecord.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                quantity: finalBalance
              }),
            });
            const stockUpdateData = await stockUpdateResponse.json();
            console.log(`Stock updated for item ${itemId}:`, stockUpdateData);
          } else {
            console.log(`⚠️ No stock record found for item ${itemId}`);
          }
        }
      }
    } catch (stockUpdateError) {
      console.error("❌ Stock update from ledger failed:", stockUpdateError);
    }
  };

  // Test function to check what's in the database
  const testDatabaseStatus = async () => {
    try {
      console.log("=== TESTING DATABASE STATUS ===");
      const response = await fetch(`${API_ENDPOINTS.GET_ASSIGNMENTS}?user_id=${currentUserId}`);
      const data = await response.json();
      
      console.log("All assignments from database:", data.assignments);
      
      if (data.assignments) {
        console.log("=== DETAILED ITEM STATUS ===");
        data.assignments.forEach((item: any, index: number) => {
          console.log(`${index + 1}. ${item.item_name}`);
          console.log(`   Status: ${item.status || 'NULL'}`);
          console.log(`   Assembly: ${item.assembly_id}`);
          console.log(`   Assigned: ${item.assigned_at}`);
          console.log(`   Returned: ${item.returned_at || 'NULL'}`);
          console.log("   ---");
        });
        
        const assignedCount = data.assignments.filter((item: any) => 
          item.status?.toLowerCase() === 'assigned' || item.status === null || item.status === undefined
        ).length;
        
        const returnedCount = data.assignments.filter((item: any) => 
          item.status?.toLowerCase() === 'returned'
        ).length;
        
        console.log(`📊 SUMMARY: ${assignedCount} assigned, ${returnedCount} returned`);
      }
    } catch (error) {
      console.error("Test error:", error);
    }
  };

  const fetchAssignedItems = async () => {
    try {
      console.log("=== FETCH ASSIGNED ITEMS DEBUG ===");
      console.log("User ID:", currentUserId);
      
      const res = await fetch(`${API_ENDPOINTS.GET_ASSIGNING}?user_id=${currentUserId}`);
      const data = await res.json();
      
      console.log("Fetch assigned response:", data);
      console.log("Assignments from API:", data.assignments);
      
      if (data.success) {
        // Transform the data to match the expected format
        const assignedItems = (data.assignments || [])
          .filter((item: any) => item.status?.toLowerCase() === 'assigned')
          .map((item: any) => {
            console.log("Processing item:", {
              id: item.id,
              item_name: item.item_name,
              assignment_id: item.assignment_id,
              status: item.status,
              quantity: item.quantity,
              qty: item.qty,
              raw_item: item
            });
            return {
              id: item.id,
              item_id: item.item_id,
              item_name: item.item_name,
              category: item.category || 'Unknown',
              status: 'assigned',
              assigned_at: item.assigned_at,
              location_name: item.location_name,
              quantity: item.quantity || item.qty || 1,
              assignment_id: item.assignment_id || item.id // Use id as assignment_id if not available
            };
          });
        console.log("Unique assignment IDs:", [...new Set(assignedItems.map((i: any) => i.assignment_id))]);
        console.log("Final assigned items:", assignedItems);
        
        setCartItems(assignedItems);
        
        setShowCart(assignedItems.length > 0);
      } else {
        console.error("Fetch assigned items failed:", data.message);
        if (data.message !== "No assigned items found") {
          console.error("API Error details:", data);
        }
      }
    } catch (error) {
      console.error("Fetch assigned error:", error);
    }
  };

  const handleReturnItem = async (itemId: number, itemName: string) => {
    // Find the item in cart
    const item = cartItems.find(item => item.item_id === itemId);
    if (!item) return;
    
    setReturnLoading(itemId);
    try {
      const response = await fetch(API_ENDPOINTS.RETURN_ITEM, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id, // Use assignment ID instead of item_id and assembly_id
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Refresh assigned items from database
        await fetchAssignedItems();
        Alert.alert("Success", "Item produced successfully");
      } else {
        Alert.alert("Error", data.message || "Failed to produce item");
      }
    } catch (error) {
      console.error("Return error:", error);
      Alert.alert("Error", "Network error");
    } finally {
      setReturnLoading(null);
    }
  };

  // Return category expansion functions
  const toggleReturnCategory = (categoryName: string) => {
    setExpandedReturnCategories(prev => 
      prev.includes(categoryName) 
        ? prev.filter(name => name !== categoryName)
        : [...prev, categoryName]
    );
  };

  const isReturnCategoryExpanded = (categoryName: string) => {
    return expandedReturnCategories.includes(categoryName);
  };

  // Return item selection functions
  const toggleReturnItemSelection = (itemId: number) => {
    if (selectedReturnItems.includes(itemId)) {
      setSelectedReturnItems(selectedReturnItems.filter(id => id !== itemId));
      // Remove quantity when deselected
      const newQuantities = { ...returnQuantities };
      delete newQuantities[itemId];
      setReturnQuantities(newQuantities);
    } else {
      setSelectedReturnItems([...selectedReturnItems, itemId]);
      // Set default quantity to 1 when selected
      setReturnQuantities({ ...returnQuantities, [itemId]: 1 });
    }
  };

  // Update return quantity for an item
  const updateReturnQuantity = (itemId: number, quantity: number) => {
    if (quantity <= 0) {
      // Remove if quantity is 0
      toggleReturnItemSelection(itemId);
    } else {
      setReturnQuantities({ ...returnQuantities, [itemId]: quantity });
    }
  };

  const selectAllAvailableItems = (assemblyItems: any[]) => {
    const availableItemIds = assemblyItems.map(item => item.item_id);
    
    if (selectedReturnItems.length === availableItemIds.length) {
      setSelectedReturnItems([]);
    } else {
      setSelectedReturnItems(availableItemIds);
    }
  };

  const confirmReturnSelectedItems = async (assignmentId: string) => {
    if (selectedReturnItems.length === 0) return;

    Alert.alert(
      "Are you sure to produce?",
      `Produce ${selectedReturnItems.length} selected items?`,
      [
        { text: "No", style: "cancel" },
        { text: "Yes", style: "destructive", onPress: () => performReturnSelectedItems(assignmentId) },
      ]
    );
  };

  // Complete test function to verify the flow
  const testCompleteFlow = async () => {
    console.log("=== TESTING COMPLETE FLOW ===");
    
    try {
      // Step 1: Check current assigned items
      console.log("Step 1: Checking current assigned items...");
      const assignedResponse = await fetch(`${API_ENDPOINTS.GET_ASSIGNMENTS}?user_id=${currentUserId}`);
      const assignedData = await assignedResponse.json();
      
      console.log("Current assigned data:", assignedData);
      
      if (assignedData.success && assignedData.assignments.length > 0) {
        const firstAssignment = assignedData.assignments[0];
        console.log("Testing with first assignment:", firstAssignment);
        
        // Step 2: Try to return this item
        console.log("Step 2: Attempting to return item...");
        const returnResponse = await fetch(API_ENDPOINTS.RETURN_ITEM, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: firstAssignment.id, // Use assignment ID
          }),
        });
        
        const returnData = await returnResponse.json();
        console.log("Return response:", returnData);
        
        if (returnData.success) {
          console.log("✅ Return successful! Now checking if cart moved to history...");
          
          // Step 3: Check if cart disappeared from assigned items
          await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
          
          const newAssignedResponse = await fetch(`${API_ENDPOINTS.GET_ASSIGNMENTS}?user_id=${currentUserId}`);
          const newAssignedData = await newAssignedResponse.json();
          
          console.log("New assigned data after return:", newAssignedData);
          
          // Step 4: Check history
          const historyResponse = await fetch(`${API_ENDPOINTS.GET_ASSIGNMENTS}?user_id=${currentUserId}&include_all=true`);
          const historyData = await historyResponse.json();
          
          console.log("History data:", historyData);
          
          Alert.alert("Test Complete", "Check console for detailed flow results");
        } else {
          Alert.alert("Return Failed", returnData.message || "Unknown error");
        }
      } else {
        Alert.alert("No Items", "No assigned items found to test");
      }
    } catch (error: any) {
      console.error("Test flow error:", error);
      Alert.alert("Test Error", error.message);
    }
  };

  // Test function to check return API directly
  const testReturnAPI = async (itemId: number, assemblyId: number) => {
    console.log("=== TESTING RETURN API DIRECTLY ===");
    console.log("Item ID:", itemId, "Assembly ID:", assemblyId);
    
    // Find the item in cart to get assignment ID
    const item = cartItems.find(item => item.item_id === itemId);
    if (!item) {
      Alert.alert("Error", "Item not found in cart");
      return;
    }
    
    try {
      const response = await fetch(API_ENDPOINTS.RETURN_ITEM, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id, // Use assignment ID
        }),
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);
      
      if (data.success) {
        // IMMEDIATELY remove the entire cart from UI
        console.log("=== TEST: IMMEDIATELY REMOVING CART FROM UI ===");
        const updatedCartItems = cartItems.filter(item => item.assembly_id !== assemblyId);
        setCartItems(updatedCartItems);
        setShowCart(updatedCartItems.length > 0);
        
        Alert.alert("API Test Success", `Item produced successfully. Cart moved to history.`);
      } else {
        Alert.alert("API Test Failed", `Status: ${response.status}, Success: ${data.success}, Message: ${data.message}`);
      }
    } catch (error: any) {
      console.error("API Test Error:", error);
      Alert.alert("API Test Error", error.message);
    }
  };

  const performReturnSelectedItems = async (assignmentId: string) => {
    console.log("=== STARTING RETURN PROCESS ===");
    console.log("Assignment ID:", assignmentId);
    console.log("Selected items to return:", selectedReturnItems);
    console.log("Return quantities:", returnQuantities);
    
    if (selectedReturnItems.length === 0) {
      Alert.alert("Error", "Please select items to produce");
      return;
    }
    
    setLoading(true);
    
    try {
      // Format items array as API expects
      const items = selectedReturnItems.map(itemId => {
        const cartItem = cartItems.find(item => item.item_id === itemId);
        return {
          item_id: itemId,
          qty: returnQuantities[itemId] || 1
        };
      });

      const requestBody = {
        assignment_id: assignmentId,
        user_id: currentUserId,
        items: items
      };

      console.log("Return request body:", JSON.stringify(requestBody, null, 2));

      // STEP 1: Return API
      console.log("=== STEP 1: RETURNING ITEMS ===");
      const returnResponse = await fetch(API_ENDPOINTS.RETURNING, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(requestBody),
      });

      const returnData = await returnResponse.json();
      console.log("Return response:", returnData);
      
      // ❌ Check if return failed
      if (!returnData.success) {
        console.error("❌ Return failed:", returnData.message);
        Alert.alert("Error", returnData.message || "Failed to return items");
        return; // STOP here if failed
      }

      console.log("✅ Return successful");

      // STEP 2: Generate Ledger (only if return succeeded)
      console.log("=== STEP 2: GENERATING LEDGER AFTER RETURN ===");
      const ledgerResponse = await fetch(API_ENDPOINTS.GENERATE_ITEM_LEDGER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const ledgerData = await ledgerResponse.json();
      console.log("Ledger generation response:", ledgerData);
      
      // ❌ Check if ledger generation failed
      if (!ledgerData.success) {
        console.error("❌ Ledger generation failed:", ledgerData.message);
        Alert.alert("Warning", "Return done but ledger generation failed");
        // Continue anyway to refresh data
        await fetchAssignedItems();
        return;
      }

      console.log("✅ Ledger generated successfully");

      // STEP 3: Update Stock from Ledger (only if ledger succeeded)
      console.log("=== STEP 3: UPDATING STOCK FROM LEDGER ===");
      await updateStockFromLedger();
      console.log("✅ Stock updated from ledger");

      // STEP 4: Create Production Reports (only if stock update succeeded)
      console.log("=== STEP 4: CREATING PRODUCTION REPORT ENTRIES FOR RETURN ===");
      let reportsFailed = false;
      
      for (const itemId of selectedReturnItems) {
        const quantity = returnQuantities[itemId] || 1;
        console.log(`Creating report for returned item ${itemId}...`);
        
        const reportResponse = await fetch(API_ENDPOINTS.ADD_PRODUCTION_REPORT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assignment_no: parseInt(assignmentId),
            item_id: itemId,
            user_id: currentUserId,
            qty: quantity,
            entry_type: "PRODUCED"
          }),
        });
        
        const reportData = await reportResponse.json();
        console.log(`Report response for item ${itemId}:`, reportData);
        
        // ❌ Check if report creation failed
        if (!reportData.success) {
          console.error(`❌ Production report failed for item ${itemId}:`, reportData.message);
          reportsFailed = true;
          break; // Stop creating more reports if one fails
        }
        
        console.log(`✅ Production report created for returned item ${itemId}`);
      }

      if (reportsFailed) {
        Alert.alert("Warning", "Some production reports could not be created");
      } else {
        console.log("✅ All production reports created successfully");
      }

      // STEP 5: Close dropdown and reset selection
      setShowReturnDropdown(null);
      setSelectedReturnItems([]);
      setReturnQuantities({});
      setExpandedReturnCategories([]);
      
      Alert.alert("Success", `${selectedReturnItems.length} items produced successfully`);
      
      // STEP 6: Refresh assigned items from database
      console.log("=== STEP 5: REFRESHING DATA ===");
      await fetchAssignedItems();
      
      console.log("✅ ALL STEPS COMPLETED SUCCESSFULLY");
      
    } catch (error: any) {
      console.error("❌ CRITICAL ERROR:", error);
      Alert.alert("Error", `Network error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Debug function to check available users
  const debugAvailableUsers = async () => {
    try {
      console.log("=== DEBUGGING AVAILABLE USERS ===");
      const response = await fetch(API_ENDPOINTS.GET_USERS);
      const data = await response.json();
      
      if (data.success && data.users) {
        console.log("Available users in database:");
        data.users.forEach((user: any) => {
          console.log(`- ID: ${user.id}, Name: ${user.name}, Email: ${user.email}`);
        });
        console.log("Current user should match one of these IDs");
      }
    } catch (error) {
      console.log("Could not fetch users for debugging");
    }
  };

  // Fetch stock data from Stock Management
  const fetchStockData = async () => {
    try {
      console.log("=== FETCHING STOCK DATA ===");
      console.log("Stock API URL:", API_ENDPOINTS.GET_STOCK);
      const response = await fetch(API_ENDPOINTS.GET_STOCK);
      console.log("Stock API Response Status:", response.status);
      console.log("Stock API Response OK:", response.ok);
      
      const data = await response.json();
      
      console.log("Stock API Response:", data);
      console.log("Stock API Response Type:", typeof data);
      console.log("Stock API Response Keys:", Object.keys(data));
      
      if (data.success) {
        console.log("✅ Stock API Success");
        console.log("Stock data received:", data.stock);
        console.log("Stock is array?:", Array.isArray(data.stock));
        console.log("Stock items count:", data.stock?.length || 0);
        
        if (data.stock && Array.isArray(data.stock)) {
          console.log("=== STOCK ITEMS DETAIL ===");
          data.stock.forEach((stock: any, index: number) => {
            console.log(`[${index}] item_id=${stock.item_id}, quantity=${stock.quantity}, item_name=${stock.item_name}`);
          });
        } else {
          console.log("❌ Stock is not an array:", data.stock);
        }
        return data.stock || [];
      } else {
        console.log("❌ Stock API returned success=false");
        console.log("Message:", data.message);
        return [];
      }
    } catch (error) {
      console.error("❌ Error fetching stock data:", error);
      console.error("Error details:", error);
      return [];
    }
  };

  // Merge items with stock data
  const mergeItemsWithStock = (items: any[], stockData: any[]) => {
    console.log("=== MERGING ITEMS WITH STOCK ===");
    console.log("Items count:", items.length);
    console.log("Stock data count:", stockData.length);
    console.log("Items:", items);
    console.log("Stock Data:", stockData);
    
    const mergedItems = items.map(item => {
      // Find stock record for this item using db_id (actual database ID)
      const stockRecord = stockData.find(stock => {
        console.log(`Comparing: stock.item_id=${stock.item_id} vs item.db_id=${item.db_id}`);
        return stock.item_id === item.db_id;
      });
      
      console.log(`Item: ${item.item_name} (DB ID: ${item.db_id}, Display ID: ${item.id})`);
      console.log(`  Stock Record Found:`, stockRecord);
      console.log(`  has_stock will be:`, stockRecord ? stockRecord.quantity > 0 : false);
      
      return {
        ...item,
        stock_quantity: stockRecord ? stockRecord.quantity : 0,
        has_stock: stockRecord ? stockRecord.quantity > 0 : false
      };
    });
    
    console.log("Merged items result:", mergedItems);
    return mergedItems;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      console.log("=== FETCHING ALL DATA WITH STOCK ===");
      
      // Fetch items, locations, and stock data in parallel
      const [itemsRes, locationsRes, stockData] = await Promise.all([
        fetch(API_ENDPOINTS.GET_ITEMS),
        fetch(API_ENDPOINTS.GET_LOCATIONS),
        fetchStockData()
      ]);

      // Process items
      console.log("=== PROCESSING ITEMS ===");
      const itemsData = await itemsRes.json();
      console.log("Items API Response:", itemsData);
      console.log("Items API Response Type:", typeof itemsData);
      
      if (itemsData.success) {
        console.log("✅ Items API Success");
        console.log("Raw items from API:", itemsData.items);
        console.log("Items count:", itemsData.items?.length || 0);
        
        // Keep original DB ID and add display ID for UI
        let itemsWithDisplayIds = itemsData.items.map((item: any, index: number) => {
          console.log(`[${index}] Item from API: id=${item.id}, item_name=${item.item_name}, category=${item.category}`);
          return {
            ...item,
            db_id: item.id, // Store original database ID
            id: index + 1   // Display ID for UI
          };
        });
        
        console.log("Items with display IDs:", itemsWithDisplayIds);
        console.log("Stock data to merge:", stockData);
        
        // Merge with stock data
        itemsWithDisplayIds = mergeItemsWithStock(itemsWithDisplayIds, stockData);
        console.log("Items after stock merge:", itemsWithDisplayIds);
        
        setItems(itemsWithDisplayIds);
        
        // Group items by category for accordion (only show items with stock)
        const categoryMap = new Map<string, Item[]>();
        itemsWithDisplayIds.forEach((item: Item) => {
          const categoryName = item.category || 'Uncategorized';
          if (!categoryMap.has(categoryName)) {
            categoryMap.set(categoryName, []);
          }
          categoryMap.get(categoryName)!.push(item);
        });
        
        // Convert to categories array
        const categoriesArray = Array.from(categoryMap.entries()).map(([name, items], index) => ({
          id: index + 1,
          name,
          items
        }));
        
        console.log("Categories array:", categoriesArray);
        setCategories(categoriesArray);
      } else {
        console.error("❌ Items API returned success=false");
      }

      // Process locations
      const locationsData = await locationsRes.json();
      console.log("Locations API response:", locationsData);
      
      if (locationsData.success) {
        // Keep original DB ID for locations too
        const locationsWithDisplayIds = (locationsData.locations || locationsData.items).map((location: any, index: number) => ({
          ...location,
          db_id: location.id, // Store original database ID
          id: index + 1       // Display ID for UI
        }));
        console.log("Processed locations:", locationsWithDisplayIds);
        setLocations(locationsWithDisplayIds);
      } else {
        console.error("Failed to load locations:", locationsData.message);
      }
    } catch (error) {
      console.error("❌ Error in fetchData:", error);
      Alert.alert("Error", "Could not load data");
    } finally {
      setLoading(false);
    }
  };

  // Test function with specific user IDs
  const testAssignmentWithUserId = async () => {
    if (!selectedItems.length || !selectedLocation) {
      Alert.alert("Error", "Please select items and location first");
      return;
    }

    const selectedItemsData = items.filter(item => selectedItems.includes(item.id));
    const itemIds = selectedItemsData.map(item => item.db_id || item.id);
    const quantity = parseInt(assignQuantity);

    console.log("=== TESTING WITH SPECIFIC USER ID ===");
  };

  // Handle item selection with quantity (for Assignment)
  const handleItemSelection = (item: Item, quantity: number) => {
    const existingIndex = selectedItemsWithQuantity.findIndex(
      selected => selected.item_id === (item.db_id || item.id)
    );

    // Validate quantity against available stock
    const availableStock = item.stock_quantity || 0;
    
    if (quantity > availableStock) {
      Alert.alert(
        "❌ Insufficient Stock",
        `Cannot issue ${quantity} units.\nAvailable stock: ${availableStock} units\n\nPlease reduce the quantity.`,
        [{ text: "OK" }]
      );
      return;
    }

    if (quantity === 0) {
      // Remove item if quantity is 0
      if (existingIndex !== -1) {
        const updated = [...selectedItemsWithQuantity];
        updated.splice(existingIndex, 1);
        setSelectedItemsWithQuantity(updated);
        
        // Update selectedItems for compatibility
        setSelectedItems(updated.map(s => s.item_id));
      }
    } else {
      // Add or update item
      const selectedItem: SelectedItemWithQuantity = {
        item_id: item.db_id || item.id,
        item_name: item.item_name,
        category: item.category,
        selected_quantity: quantity,
        available_quantity: availableStock
      };

      if (existingIndex !== -1) {
        // Update existing
        const updated = [...selectedItemsWithQuantity];
        updated[existingIndex] = selectedItem;
        setSelectedItemsWithQuantity(updated);
      } else {
        // Add new
        setSelectedItemsWithQuantity([...selectedItemsWithQuantity, selectedItem]);
      }
      
      // Update selectedItems for compatibility
      const updatedIds = [...selectedItemsWithQuantity.map(s => s.item_id)];
      if (!updatedIds.includes(item.db_id || item.id)) {
        updatedIds.push(item.db_id || item.id);
      }
      setSelectedItems(updatedIds);
    }
  };

  // Handle return item selection with quantity (for Return - no stock check)
  const handleReturnItemSelection = (item: any, quantity: number) => {
    if (quantity === 0) {
      // Remove item if quantity is 0
      toggleReturnItemSelection(item.item_id);
    } else {
      // Update return quantity
      updateReturnQuantity(item.item_id, quantity);
    }
  };

  // Get selected quantity for an item
  const getSelectedQuantity = (item: Item): number => {
    const selected = selectedItemsWithQuantity.find(
      s => s.item_id === (item.db_id || item.id)
    );
    return selected ? selected.selected_quantity : 0;
  };

  // Check if item is selected
  const isItemSelected = (item: Item): boolean => {
    return selectedItemsWithQuantity.some(
      s => s.item_id === (item.db_id || item.id)
    );
  };

  const handleAssign = async () => {
    if (selectedItemsWithQuantity.length === 0 || !selectedLocation) {
      Alert.alert("Error", "Please select items with quantities and location");
      return;
    }

    setSubmitLoading(true);
    try {
      console.log("=== STEP 1: ASSIGNMENT ===");
      console.log("Selected items with quantities:", selectedItemsWithQuantity);
      console.log("User ID:", currentUserId);

      // Generate unique assignment_id (integer)
      const assignmentId = Math.floor(Date.now() / 1000);

      // Format items array as API expects
      const items = selectedItemsWithQuantity.map(item => ({
        item_id: item.item_id,
        qty: item.selected_quantity
      }));

      const requestBody = {
        assignment_id: assignmentId,
        user_id: currentUserId,
        location_id: selectedLocation,
        items: items
      };

      console.log("Request body:", JSON.stringify(requestBody, null, 2));

      // STEP 1: Assignment API
      const assignResponse = await fetch(API_ENDPOINTS.ASSIGNING, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const assignData = await assignResponse.json();
      console.log("Assignment response:", assignData);
      
      // ❌ Check if assignment failed
      if (!assignData.success) {
        console.error("❌ Assignment failed:", assignData.message);
        Alert.alert("Error", assignData.message || "Failed to assign items");
        return; // STOP here if failed
      }

      console.log("✅ Assignment successful");

      // STEP 2: Generate Ledger (only if assignment succeeded)
      console.log("=== STEP 2: GENERATING LEDGER ===");
      const ledgerResponse = await fetch(API_ENDPOINTS.GENERATE_ITEM_LEDGER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const ledgerData = await ledgerResponse.json();
      console.log("Ledger generation response:", ledgerData);
      
      // ❌ Check if ledger generation failed
      if (!ledgerData.success) {
        console.error("❌ Ledger generation failed:", ledgerData.message);
        Alert.alert("Warning", "Assignment done but ledger generation failed");
        // Continue anyway to refresh data
        await fetchAssignedItems();
        await fetchData();
        return;
      }

      console.log("✅ Ledger generated successfully");

      // STEP 3: Update Stock from Ledger (only if ledger succeeded)
      console.log("=== STEP 3: UPDATING STOCK FROM LEDGER ===");
      await updateStockFromLedger();
      console.log("✅ Stock updated from ledger");

      // STEP 4: Create Production Reports (only if stock update succeeded)
      console.log("=== STEP 4: CREATING PRODUCTION REPORT ENTRIES ===");
      let reportsFailed = false;
      
      for (const item of selectedItemsWithQuantity) {
        console.log(`Creating report for item ${item.item_id}...`);
        
        const reportResponse = await fetch(API_ENDPOINTS.ADD_PRODUCTION_REPORT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assignment_no: assignmentId,
            item_id: item.item_id,
            user_id: currentUserId,
            qty: item.selected_quantity,
            entry_type: "ISSUED"
          }),
        });
        
        const reportData = await reportResponse.json();
        console.log(`Report response for item ${item.item_id}:`, reportData);
        
        // ❌ Check if report creation failed
        if (!reportData.success) {
          console.error(`❌ Production report failed for item ${item.item_id}:`, reportData.message);
          reportsFailed = true;
          break; // Stop creating more reports if one fails
        }
        
        console.log(`✅ Production report created for item ${item.item_id}`);
      }

      if (reportsFailed) {
        Alert.alert("Warning", "Some production reports could not be created");
      } else {
        console.log("✅ All production reports created successfully");
      }

      // STEP 5: Show success message
      const successMessage = selectedItemsWithQuantity.map(item => 
        `${item.item_name}: ${item.selected_quantity}`
      ).join('\n');
      
      Alert.alert(
        "Issue Successful!", 
        `Items issued:\n${successMessage}`,
        [{ text: "OK", style: "default" }]
      );
      
      // STEP 6: Refresh data
      console.log("=== STEP 5: REFRESHING DATA ===");
      await fetchAssignedItems();
      await fetchData();
      
      // Reset form
      setSelectedItemsWithQuantity([]);
      setSelectedItems([]);
      setSelectedLocation(null);
      
      console.log("✅ ALL STEPS COMPLETED SUCCESSFULLY");

    } catch (error: any) {
      console.error("❌ CRITICAL ERROR:", error);
      Alert.alert("Error", `Network error: ${error.message}`);
    } finally {
      setSubmitLoading(false);
    }
  };

  const getSelectedItemsText = () => {
    if (selectedItems.length === 0) return "Select Items";
    if (selectedItems.length === 1) {
      const item = items.find(item => item.id === selectedItems[0]);
      return item ? item.item_name : "Select Items";
    }
    return `${selectedItems.length} items selected`;
  };

  // Item selection and accordion functions
  const toggleCategory = (categoryId: number) => {
    setExpandedCategories(prev => 
      prev.includes(categoryId) 
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const isCategoryExpanded = (categoryId: number) => {
    return expandedCategories.includes(categoryId);
  };

  const toggleItemSelection = (item: Item) => {
    if (!item.has_stock) {
      Alert.alert("Out of Stock", `${item.item_name} is currently out of stock`);
      return;
    }

    const currentQuantity = getSelectedQuantity(item);
    if (currentQuantity > 0) {
      // Item is selected, remove it
      handleItemSelection(item, 0);
    } else {
      // Item is not selected, add with quantity 1
      handleItemSelection(item, 1);
    }
  };

  const selectAllItems = () => {
    if (selectedItems.length === items.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(items.map(item => item.id));
    }
  };

  const getSelectedLocationName = () => {
    const location = locations.find(loc => (loc.db_id || loc.id) === selectedLocation);
    return location ? location.location_name : "Select Location";
  };

  // Filter items based on search query and category
  const getFilteredCategories = () => {
    let filteredCategories = categories;

    // Filter by selected category
    if (selectedCategoryFilter) {
      filteredCategories = categories.filter(cat => cat.name === selectedCategoryFilter);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filteredCategories = filteredCategories.map(category => ({
        ...category,
        items: category.items.filter(item => 
          item.item_name.toLowerCase().includes(query)
        )
      })).filter(category => category.items.length > 0);
    }

    return filteredCategories;
  };

  // Get unique category names for filter chips
  const getCategoryNames = () => {
    return [...new Set(categories.map(cat => cat.name))];
  };
  useEffect(()=>{
     console.log("=== CART ITEMS ===");
console.log("880line",cartItems);
  },[cartItems])

  const toggleSidebar = () => {
    const toValue = sidebarOpen ? 0 : 1;
    Animated.spring(sidebarAnim, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
    setSidebarOpen(!sidebarOpen);
  };

  const handleLogout = () => {
    router.replace("/");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Issue</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Sidebar */}
      <Animated.View 
        style={[
          styles.sidebar, 
          { 
            transform: [{ 
              translateX: sidebarAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-250, 0],
              })
            }] 
          }
        ]}
      >
        <View style={styles.sidebarHeader}>
          <Text style={styles.sidebarTitle}>Menu</Text>
          <TouchableOpacity onPress={toggleSidebar}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity 
          style={[styles.sidebarItem, styles.activeSidebarItem]}
          onPress={() => {
            toggleSidebar();
            // Already on assign page
          }}
        >
          <Ionicons name="construct-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Issue</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            console.log("=== HISTORY NAVIGATION DEBUG ===");
            console.log("Current User:", currentUser);
            console.log("Current User ID:", currentUserId);
            console.log("Navigating to history...");
            
            toggleSidebar();
            router.push({
              pathname: "/history",
              params: { 
                user: currentUser, 
                name: currentUser,
                user_id: currentUserId 
              }
            });
          }}
        >
          <Ionicons name="time-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>History</Text>
        </TouchableOpacity>


         <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            toggleSidebar();
            handleLogout();
          }}
        >
          <Ionicons name="log-out-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Logout</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Overlay */}
      {sidebarOpen && (
        <TouchableOpacity 
          style={styles.overlay} 
          activeOpacity={1} 
          onPress={toggleSidebar}
        />
      )}
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
          <Ionicons name="menu" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Issue</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={fetchData} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Assignment Groups */}
        {showCart && cartItems.length > 0 && (
          <View style={styles.basicCartSection}>
            
           
            {/* Group items by assignment_id */}
            
            {
              
Object.entries(
  (() => {
    const groups: Record<string, any[]> = {};

    cartItems.forEach((item) => {
      const assignmentId = item.assignment_id 
        ? item.assignment_id.toString() 
        : `single-${item.id}`;

      if (!groups[assignmentId]) {
        groups[assignmentId] = [];
      }

      groups[assignmentId].push(item);
    });

    console.log("=== GROUPING DEBUG ===");
    console.log("Cart Items Count:", cartItems.length);
    console.log("Cart Items Full:", cartItems);
    console.log("Assignment IDs:", cartItems.map(i => i.assignment_id));
    console.log("Assignment IDs (with types):", cartItems.map(i => ({ id: i.id, assignment_id: i.assignment_id, type: typeof i.assignment_id })));
    console.log("Grouped Data:", groups); // 👈 Debug log
    return groups;
  })()
).map(([assignmentId, groupItems], groupIndex) => (
              <View key={`assignment-${assignmentId}`} style={styles.basicAssignmentGroup}>
                {/* Cart Header */}
                <Text style={styles.cartHeaderText}>📦 Issue #{groupIndex + 1} ({groupItems.length} items)</Text>
                
                {/* Location (show once per group) */}
                <Text style={styles.cartLocationText}>Location: {groupItems[0]?.location_name || 'Unknown Location'}</Text>
                
                {/* Issued Date */}
                <Text style={styles.cartDateText}>Issued: {groupItems[0]?.assigned_at ? new Date(groupItems[0].assigned_at).toLocaleDateString() : 'N/A'}</Text>

                {/* Items List (Simple) */}
                <View style={styles.itemsListContainer}>
                  {groupItems.map((item, index) => (
                    <View key={`${item.id}-${item.item_id}`} style={styles.itemListRow}>
                      <Text style={styles.itemListText}>
                        {index + 1}. {item.item_name}
                      </Text>
                      {item.quantity && (
                        <View style={styles.itemQuantityBadge}>
                          <Text style={styles.itemQuantityText}>Qty: {item.quantity}</Text>
                        </View>
                      )}
                    </View>
                  ))}
                </View>
                
                {/* Status and Produce Button */}
                <View style={styles.cartFooter}>
                  <Text style={styles.cartStatusText}>Status: ISSUED</Text>
                  <TouchableOpacity 
                    style={styles.cartReturnButton}
                    onPress={() => {
                      if (showReturnDropdown === assignmentId) {
                        setShowReturnDropdown(null);
                        setSelectedReturnItems([]);
                      } else {
                        setShowReturnDropdown(assignmentId);
                        setSelectedReturnItems([]);
                      }
                    }}
                  >
                    <Text style={styles.cartReturnButtonText}>
                      {showReturnDropdown === assignmentId ? "Cancel" : "Produce"}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Return Items Dropdown - Attractive Design like Assign */}
                {showReturnDropdown === assignmentId && (
                  <View style={styles.returnDropdown}>
                    <Text style={styles.returnDropdownTitle}>Select items to produce:</Text>
                    
                    {/* Search Bar for Return Items */}
                    <View style={styles.returnSearchContainer}>
                      <Ionicons name="search" size={16} color="#999" />
                      <TextInput
                        style={styles.returnSearchInput}
                        placeholder="Search items..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholderTextColor="#999"
                      />
                      {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery("")}>
                          <Ionicons name="close-circle" size={16} color="#999" />
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Category Filter Chips for Return Items */}
                    <ScrollView 
                      horizontal 
                      showsHorizontalScrollIndicator={false}
                      style={styles.returnCategoryChipsContainer}
                      contentContainerStyle={styles.returnCategoryChipsContent}
                    >
                      <TouchableOpacity
                        style={[
                          styles.returnCategoryChip,
                          !selectedCategoryFilter && styles.returnCategoryChipActive
                        ]}
                        onPress={() => setSelectedCategoryFilter(null)}
                      >
                        <Text style={[
                          styles.returnCategoryChipText,
                          !selectedCategoryFilter && styles.returnCategoryChipTextActive
                        ]}>
                          All
                        </Text>
                      </TouchableOpacity>
                      
                      {getCategoryNames().map((categoryName) => (
                        <TouchableOpacity
                          key={categoryName}
                          style={[
                            styles.returnCategoryChip,
                            selectedCategoryFilter === categoryName && styles.returnCategoryChipActive
                          ]}
                          onPress={() => setSelectedCategoryFilter(
                            selectedCategoryFilter === categoryName ? null : categoryName
                          )}
                        >
                          <Text style={[
                            styles.returnCategoryChipText,
                            selectedCategoryFilter === categoryName && styles.returnCategoryChipTextActive
                          ]}>
                            {categoryName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    
                    {/* Attractive Return Dropdown Design */}
                    <View style={styles.attractiveReturnDropdown}>
                      <View style={styles.returnDropdownHeader}>
                        <View style={styles.returnDropdownHeaderLeft}>
                          <Ionicons name="return-down-back-outline" size={20} color="#dc3545" />
                          <Text style={styles.returnDropdownHeaderText}>
                            {selectedReturnItems.length === 0 
                              ? "Choose items to produce" 
                              : selectedReturnItems.length === 1 
                                ? `1 item selected`
                                : `${selectedReturnItems.length} items selected`
                            }
                          </Text>
                        </View>
                        <Ionicons 
                          name="chevron-down" 
                          size={20} 
                          color="#dc3545" 
                        />
                      </View>
                    </View>
                    
                    {/* Dropdown List with Categories - Same as Assign */}
                    <View style={styles.attractiveReturnDropdownList}>
                      <ScrollView 
                        style={styles.returnDropdownScrollView}
                        nestedScrollEnabled={true}
                        showsVerticalScrollIndicator={true}
                        bounces={false}
                      >
                        {/* Group filtered items by category */}
                        {(() => {
                          const filteredCategories = getFilteredCategories();
                          
                          if (filteredCategories.length === 0) {
                            return (
                              <View style={styles.noResultsContainer}>
                                <Ionicons name="search-outline" size={40} color="#ccc" />
                                <Text style={styles.noResultsText}>No items found</Text>
                                <Text style={styles.noResultsSubtext}>Try different search or filter</Text>
                              </View>
                            );
                          }
                          
                          return filteredCategories.map((category) => (
                            <View key={`return-category-${category.name}`} style={styles.returnCategoryDropdownSection}>
                              {/* Category Header with +/- button */}
                              <TouchableOpacity 
                                style={styles.returnCategoryDropdownHeader}
                                onPress={() => toggleReturnCategory(category.name)}
                              >
                                <View style={styles.returnCategoryHeaderContent}>
                                  <Ionicons name="folder-outline" size={16} color="#666" />
                                  <Text style={styles.returnCategoryDropdownTitle}>{category.name}</Text>
                                </View>
                                <View style={styles.returnCategoryHeaderRight}>
                                  <Text style={styles.returnCategoryDropdownCount}>({category.items.length})</Text>
                                  <Ionicons 
                                    name={isReturnCategoryExpanded(category.name) ? "remove" : "add"} 
                                    size={18} 
                                    color="#dc3545" 
                                  />
                                </View>
                              </TouchableOpacity>
                              
                              {/* Category Items (Expandable) */}
                              {isReturnCategoryExpanded(category.name) && (
                                <View style={styles.returnCategoryDropdownItems}>
                                  {category.items.map((cartItem, itemIndex) => (
                                    <View
                                      key={`return-item-${cartItem.db_id}-${itemIndex}`}
                                      style={[
                                        styles.returnItemDropdownRow,
                                        selectedReturnItems.includes(cartItem.db_id) && styles.selectedReturnItemDropdownRow,
                                        itemIndex === category.items.length - 1 && styles.lastReturnItemInCategory
                                      ]}
                                    >
                                      <TouchableOpacity
                                        style={styles.returnItemDropdownContent}
                                        onPress={() => toggleReturnItemSelection(cartItem.db_id)}
                                      >
                                        <View style={styles.returnItemDropdownLeft}>
                                          <View style={styles.returnItemDropdownIcon}>
                                            <Ionicons 
                                              name="cube" 
                                              size={14} 
                                              color={selectedReturnItems.includes(cartItem.db_id) ? "#dc3545" : "#999"} 
                                            />
                                          </View>
                                          <View style={styles.itemNameContainer}>
                                            <Text style={[
                                              styles.returnItemDropdownText,
                                              selectedReturnItems.includes(cartItem.db_id) && styles.selectedReturnItemDropdownText
                                            ]}>
                                              {cartItem.item_name}
                                            </Text>
                                            {cartItem.quantity && (
                                              <Text style={styles.itemQuantitySubtext}>
                                                Available: {cartItem.quantity}
                                              </Text>
                                            )}
                                          </View>
                                        </View>
                                        
                                        <View style={styles.returnItemDropdownRight}>
                                          <View style={[
                                            styles.returnItemDropdownCheckbox,
                                            selectedReturnItems.includes(cartItem.db_id) && styles.checkedReturnItemDropdownCheckbox
                                          ]}>
                                            {selectedReturnItems.includes(cartItem.db_id) && (
                                              <Ionicons name="checkmark" size={12} color="#fff" />
                                            )}
                                          </View>
                                        </View>
                                      </TouchableOpacity>
                                      
                                      {/* Quantity Input - Show when item is selected */}
                                      {selectedReturnItems.includes(cartItem.db_id) && (
                                        <View style={styles.returnQuantityInputContainer}>
                                          <Text style={styles.returnQuantityLabel}>Produce Qty:</Text>
                                          <View style={styles.quantityControlContainer}>
                                            <TouchableOpacity 
                                              style={styles.quantityButton}
                                              onPress={() => {
                                                const currentQty = returnQuantities[cartItem.db_id] || 1;
                                                if (currentQty > 1) {
                                                  updateReturnQuantity(cartItem.db_id, currentQty - 1);
                                                }
                                              }}
                                            >
                                              <Text style={styles.quantityButtonText}>−</Text>
                                            </TouchableOpacity>
                                            
                                            <TextInput
                                              style={styles.quantityInput}
                                              value={String(returnQuantities[cartItem.db_id] || 1)}
                                              onChangeText={(text) => {
                                                const qty = parseInt(text) || 0;
                                                if (qty > 0) {
                                                  updateReturnQuantity(cartItem.db_id, qty);
                                                }
                                              }}
                                              keyboardType="number-pad"
                                              maxLength={3}
                                            />
                                            
                                            <TouchableOpacity 
                                              style={styles.quantityButton}
                                              onPress={() => {
                                                const currentQty = returnQuantities[cartItem.db_id] || 1;
                                                updateReturnQuantity(cartItem.db_id, currentQty + 1);
                                              }}
                                            >
                                              <Text style={styles.quantityButtonText}>+</Text>
                                            </TouchableOpacity>
                                          </View>
                                        </View>
                                      )}
                                    </View>
                                  ))}
                                </View>
                              )}
                            </View>
                          ));
                        })()}
                      </ScrollView>
                    </View>
                    
                    <View style={styles.returnDropdownFooter}>
                      <TouchableOpacity 
                        style={styles.selectAllReturnBtn}
                        onPress={() => {
                          const allItemIds = items.map(item => item.db_id).filter((id): id is number => id !== undefined);
                          if (selectedReturnItems.length === allItemIds.length) {
                            setSelectedReturnItems([]);
                          } else {
                            setSelectedReturnItems(allItemIds);
                          }
                        }}
                      >
                        <Text style={styles.selectAllReturnText}>
                          {selectedReturnItems.length === items.length ? "Deselect All" : "Select All"}
                        </Text>
                      </TouchableOpacity>
                      
                      <TouchableOpacity 
                        style={[
                          styles.confirmReturnBtn,
                          selectedReturnItems.length === 0 && styles.confirmReturnBtnDisabled
                        ]}
                        onPress={() => {
                          console.log("=== CONFIRM RETURN CLICKED ===");
                          console.log("Selected items:", selectedReturnItems);
                          
                          if (selectedReturnItems.length === 0) {
                            Alert.alert("Error", "Please select items to produce");
                            return;
                          }
                          
                          // Direct return without confirmation dialog
                          performReturnSelectedItems(assignmentId);
                        }}
                        disabled={selectedReturnItems.length === 0 || loading}
                      >
                        <Text style={styles.confirmReturnBtnText}>
                          {loading ? "Producing..." : `Produce ${selectedReturnItems.length} Items`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Success Message */}
        {showSuccess && (
          <View style={styles.successContainer}>
            <View style={styles.successCard}>
              <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
              <Text style={styles.successTitle}>Done!</Text>
              <Text style={styles.successMessage}>
                {selectedItems.length > 1 
                  ? `${selectedItems.length} items successfully issued to location`
                  : 'Item successfully issued to location'
                }
              </Text>
            </View>
          </View>
        )}

        {/* Form - Always show */}
        {!showSuccess && (
        <View style={styles.form}>
          
          {/* Attractive Item Selector Dropdown */}
          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Select Items ({selectedItems.length} selected)</Text>
              {items.length > 0 && (
                <TouchableOpacity 
                  style={styles.selectAllBtn}
                  onPress={selectAllItems}
                >
                  <Text style={styles.selectAllText}>
                    {selectedItems.length === items.length ? "Deselect All" : "Select All"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            
            {/* Attractive Dropdown */}
            <TouchableOpacity 
              style={styles.attractiveDropdown}
              onPress={() => setShowItemDropdown(!showItemDropdown)}
            >
              <View style={styles.dropdownHeader}>
                <View style={styles.dropdownHeaderLeft}>
                  <Ionicons name="cube-outline" size={20} color="#007AFF" />
                  <Text style={styles.dropdownHeaderText}>
                    {selectedItems.length === 0 
                      ? "Choose items to issue" 
                      : selectedItems.length === 1 
                        ? `${items.find(item => item.id === selectedItems[0])?.item_name || '1 item selected'}`
                        : `${selectedItems.length} items selected`
                    }
                  </Text>
                </View>
                <Ionicons 
                  name={showItemDropdown ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color="#007AFF" 
                />
              </View>
            </TouchableOpacity>
            
            {/* Dropdown List with Categories */}
            {showItemDropdown && (
              <View style={styles.attractiveDropdownList}>
                {/* Search Bar */}
                <View style={styles.searchContainer}>
                  <Ionicons name="search" size={18} color="#999" />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search items..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#999"
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery("")}>
                      <Ionicons name="close-circle" size={18} color="#999" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Category Filter Chips */}
                <ScrollView 
                  horizontal 
                  style={styles.categoryChipsContainer}
                  showsHorizontalScrollIndicator={false}
                >
                  <TouchableOpacity
                    style={[
                      styles.categoryChip,
                      !selectedCategoryFilter && styles.categoryChipActive
                    ]}
                    onPress={() => setSelectedCategoryFilter(null)}
                  >
                    <Text style={[
                      styles.categoryChipText,
                      !selectedCategoryFilter && styles.categoryChipTextActive
                    ]}>
                      All
                    </Text>
                  </TouchableOpacity>
                  {getCategoryNames().map((categoryName) => (
                    <TouchableOpacity
                      key={categoryName}
                      style={[
                        styles.categoryChip,
                        selectedCategoryFilter === categoryName && styles.categoryChipActive
                      ]}
                      onPress={() => setSelectedCategoryFilter(
                        selectedCategoryFilter === categoryName ? null : categoryName
                      )}
                    >
                      <Text style={[
                        styles.categoryChipText,
                        selectedCategoryFilter === categoryName && styles.categoryChipTextActive
                      ]}>
                        {categoryName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <ScrollView 
                  style={styles.dropdownScrollView}
                  nestedScrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                  bounces={false}
                >
                  {getFilteredCategories().length === 0 ? (
                    <View style={styles.noResultsContainer}>
                      <Ionicons name="search-outline" size={40} color="#ccc" />
                      <Text style={styles.noResultsText}>No items found</Text>
                      <Text style={styles.noResultsSubtext}>Try a different search term</Text>
                    </View>
                  ) : (
                    getFilteredCategories().map((category) => (
                    <View key={category.id} style={styles.categoryDropdownSection}>
                      {/* Clickable Category Header with +/- button */}
                      <TouchableOpacity 
                        style={styles.categoryDropdownHeader}
                        onPress={() => toggleCategory(category.id)}
                      >
                        <View style={styles.categoryHeaderContent}>
                          <Ionicons name="folder-outline" size={16} color="#666" />
                          <Text style={styles.categoryDropdownTitle}>{category.name}</Text>
                        </View>
                        <View style={styles.categoryHeaderRight}>
                          <Text style={styles.categoryDropdownCount}>({category.items.length})</Text>
                          <Ionicons 
                            name={isCategoryExpanded(category.id) ? "remove" : "add"} 
                            size={18} 
                            color="#007AFF" 
                          />
                        </View>
                      </TouchableOpacity>
                      
                      {/* Category Items (Expandable) */}
                      {isCategoryExpanded(category.id) && (
                        <View style={styles.categoryDropdownItems}>
                          {category.items.map((item, index) => (
                            <View
                              key={item.id}
                              style={[
                                styles.itemDropdownRow,
                                isItemSelected(item) && styles.selectedItemDropdownRow,
                                !item.has_stock && styles.outOfStockItemRow,
                                index === category.items.length - 1 && styles.lastItemInCategory
                              ]}
                            >
                              <TouchableOpacity
                                style={styles.itemDropdownContent}
                                onPress={() => toggleItemSelection(item)}
                                disabled={!item.has_stock}
                              >
                                <View style={styles.itemDropdownLeft}>
                                  <View style={styles.itemDropdownIcon}>
                                    <Ionicons 
                                      name="cube" 
                                      size={14} 
                                      color={
                                        !item.has_stock ? "#ccc" :
                                        isItemSelected(item) ? "#007AFF" : "#999"
                                      } 
                                    />
                                  </View>
                                  <View style={styles.itemInfoContainer}>
                                    <Text style={[
                                      styles.itemDropdownText,
                                      isItemSelected(item) && styles.selectedItemDropdownText,
                                      !item.has_stock && styles.outOfStockItemText
                                    ]}>
                                      {item.item_name}
                                    </Text>
                                    <Text style={[
                                      styles.stockQuantityText,
                                      !item.has_stock && styles.outOfStockText
                                    ]}>
                                      {item.has_stock 
                                        ? `Stock: ${item.stock_quantity} available`
                                        : "Out of Stock"
                                      }
                                    </Text>
                                  </View>
                                </View>
                                
                                <View style={styles.itemDropdownRight}>
                                  {item.has_stock ? (
                                    <View style={[
                                      styles.itemDropdownCheckbox,
                                      isItemSelected(item) && styles.checkedItemDropdownCheckbox
                                    ]}>
                                      {isItemSelected(item) && (
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                      )}
                                    </View>
                                  ) : (
                                    <View style={styles.outOfStockBadge}>
                                      <Text style={styles.outOfStockBadgeText}>Out</Text>
                                    </View>
                                  )}
                                </View>
                              </TouchableOpacity>
                              
                              {/* Quantity Selector for Selected Items */}
                              {isItemSelected(item) && item.has_stock && (
                                <View style={styles.quantitySelector}>
                                  <View style={styles.quantitySelectorHeader}>
                                    <Text style={styles.quantitySelectorLabel}>Quantity:</Text>
                                    <Text style={styles.availableStockText}>
                                      Available: {item.stock_quantity || 0}
                                    </Text>
                                  </View>
                                  <View style={styles.quantityControls}>
                                    <TouchableOpacity
                                      style={styles.quantityButton}
                                      onPress={() => {
                                        const current = getSelectedQuantity(item);
                                        if (current > 1) {
                                          handleItemSelection(item, current - 1);
                                        }
                                      }}
                                    >
                                      <Ionicons name="remove" size={16} color="#007AFF" />
                                    </TouchableOpacity>
                                    
                                    <Text style={styles.quantityDisplay}>
                                      {getSelectedQuantity(item)}
                                    </Text>
                                    
                                    {(() => {
                                      const current = getSelectedQuantity(item);
                                      const maxStock = item.stock_quantity || 0;
                                      const isMaxReached = current >= maxStock;
                                      
                                      return (
                                        <TouchableOpacity
                                          style={[
                                            styles.quantityButton,
                                            isMaxReached && styles.quantityButtonDisabled
                                          ]}
                                          onPress={() => {
                                            if (current < maxStock) {
                                              handleItemSelection(item, current + 1);
                                            } else {
                                              Alert.alert(
                                                "❌ Stock Limit Reached",
                                                `Maximum available stock is ${maxStock} units.`,
                                                [{ text: "OK" }]
                                              );
                                            }
                                          }}
                                          disabled={isMaxReached}
                                        >
                                          <Ionicons 
                                            name="add" 
                                            size={16} 
                                            color={isMaxReached ? "#ccc" : "#007AFF"} 
                                          />
                                        </TouchableOpacity>
                                      );
                                    })()}
                                  </View>
                                  <View style={styles.remainingStockContainer}>
                                    <Text style={styles.remainingStockLabel}>After Issue:</Text>
                                    <Text style={[
                                      styles.remainingStockValue,
                                      ((item.stock_quantity || 0) - getSelectedQuantity(item)) <= 5 && styles.lowStockWarning
                                    ]}>
                                      {(item.stock_quantity || 0) - getSelectedQuantity(item)} units
                                    </Text>
                                  </View>
                                </View>
                              )}
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  ))
                  )}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Select Location */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Issue Location</Text>
            <TouchableOpacity 
              style={[
                styles.dropdown, 
                assignedLocationId ? styles.disabledDropdown : null
              ]}
              onPress={() => {
                if (!assignedLocationId) {
                  setShowLocationDropdown(!showLocationDropdown);
                }
              }}
              disabled={!!assignedLocationId}
            >
              <Text style={[
                styles.dropdownText, 
                assignedLocationId ? styles.disabledText : null
              ]}>
                {getSelectedLocationName()}
              </Text>
              {!assignedLocationId && (
                <Ionicons name={showLocationDropdown ? "chevron-up" : "chevron-down"} size={20} color="#666" />
              )}
              {assignedLocationId && (
                <Ionicons name="lock-closed" size={20} color="#999" />
              )}
            </TouchableOpacity>
            
            {assignedLocationId && (
              <Text style={styles.lockedLocationText}>
                📍 This location is assigned to you
              </Text>
            )}
            
            {!assignedLocationId && showLocationDropdown && (
              <ScrollView 
                style={styles.dropdownList} 
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={true}
                bounces={false}
              >
                {locations.length > 0 ? locations.map((location, index) => (
                  <TouchableOpacity
                    key={location.id}
                    style={[
                      styles.dropdownItem,
                      selectedLocation === (location.db_id || location.id) && styles.selectedDropdownItem,
                      index === locations.length - 1 && { borderBottomWidth: 0 }
                    ]}
                    onPress={() => {
                      setSelectedLocation(location.db_id || location.id); // Use database ID
                      setShowLocationDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <Text style={[
                        styles.dropdownItemText,
                        selectedLocation === (location.db_id || location.id) && styles.selectedDropdownItemText
                      ]}>
                        {location.location_name}
                      </Text>
                      <Text style={styles.dropdownItemSubtext}>
                        Type: {location.location_type || 'Warehouse'}
                      </Text>
                    </View>
                    {selectedLocation === (location.db_id || location.id) && (
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    )}
                  </TouchableOpacity>
                )) : (
                  <View style={styles.emptyDropdown}>
                    <Text style={styles.emptyDropdownText}>No locations available</Text>
                    <Text style={styles.emptyDropdownSubtext}>Please add locations in Location Master</Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>

          {/* Issue Button */}
          <TouchableOpacity 
            style={[
              styles.assignButton,
              (selectedItemsWithQuantity.length === 0 || !selectedLocation) && styles.assignButtonDisabled
            ]}
            onPress={handleAssign}
            disabled={selectedItemsWithQuantity.length === 0 || !selectedLocation || submitLoading}
          >
            {submitLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.assignButtonText}>
                {selectedItemsWithQuantity.length > 0 
                  ? `Issue ${selectedItemsWithQuantity.length} Items (${selectedItemsWithQuantity.reduce((sum, item) => sum + item.selected_quantity, 0)} total qty)`
                  : 'Issue Items'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
        )}

        {/* Show empty state when all items produced */}
        {showCart && cartItems.length === 0 && (
          <View style={styles.emptyAssignedSection}>
            <Ionicons name="basket-outline" size={60} color="#ccc" />
            <Text style={styles.emptyAssignedText}>All items have been produced</Text>
            <Text style={styles.emptyAssignedSubtext}>Use the form below to issue new items</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  menuBtn: {
    padding: 8,
    marginRight: 15,
  },
  headerCenter: {
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  refreshBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  form: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  selectAllBtn: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  selectAllText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  quantityFieldInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    backgroundColor: "#fff",
    textAlign: "center",
  },
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 15,
    backgroundColor: "#fff",
  },
  disabledDropdown: {
    backgroundColor: "#f8f8f8",
    opacity: 0.6,
  },
  dropdownText: {
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  disabledText: {
    color: "#999",
  },
  lockedLocationText: {
    fontSize: 12,
    color: "#28a745",
    marginTop: 8,
    fontWeight: "500",
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginTop: 5,
    maxHeight: 250,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownItemContent: {
    flex: 1,
  },
  dropdownItemText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  dropdownItemSubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  selectedDropdownItem: {
    backgroundColor: "#f0f8ff",
    borderLeftWidth: 3,
    borderLeftColor: "#007AFF",
  },
  selectedDropdownItemText: {
    color: "#007AFF",
    fontWeight: "600",
  },
  checkboxContainer: {
    marginLeft: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  checkedCheckbox: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  assignButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },
  assignButtonDisabled: {
    backgroundColor: "#ccc",
  },
  assignButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  successContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 100,
  },
  successCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 2,
    borderColor: "#4CAF50",
  },
  successTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#4CAF50",
    marginTop: 20,
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    lineHeight: 22,
  },
  // Assigned Items Styles
  assignedItemsSection: {
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: "#28a745",
  },
  assignedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  assignedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  assignedTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#28a745",
  },
  // New Cart Structure Styles
  basicCartSection: {
    margin: 12,
  },
  basicAssignmentGroup: {
    backgroundColor: "#fff",
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  cartHeaderText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  cartLocationText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  cartDateText: {
    fontSize: 11,
    color: "#999",
    marginBottom: 8,
    fontStyle: "italic",
  },
  itemsListContainer: {
    marginBottom: 8,
  },
  itemListRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  itemListText: {
    fontSize: 13,
    color: "#333",
    flex: 1,
  },
  itemQuantityBadge: {
    backgroundColor: "#e8f5e8",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  itemQuantityText: {
    fontSize: 11,
    color: "#28a745",
    fontWeight: "600",
  },
  cartFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  cartStatusText: {
    fontSize: 12,
    color: "#28a745",
    fontWeight: "bold",
  },
  cartReturnButton: {
    backgroundColor: "#dc3545",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  cartReturnButtonText: {
    color: "#fff",
    fontSize: 11,
  },
  // Return Dropdown Styles
  returnDropdown: {
    backgroundColor: "#f8f9fa",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    padding: 8,
    marginTop: 4,
  },
  returnDropdownTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 6,
  },
  // Return Search Bar Styles
  returnSearchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    gap: 8,
  },
  returnSearchInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    paddingVertical: 0,
  },
  // Return Category Chips Styles
  returnCategoryChipsContainer: {
    marginBottom: 8,
    maxHeight: 40,
  },
  returnCategoryChipsContent: {
    paddingRight: 8,
    gap: 6,
  },
  returnCategoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  returnCategoryChipActive: {
    backgroundColor: "#dc3545",
    borderColor: "#dc3545",
  },
  returnCategoryChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#666",
  },
  returnCategoryChipTextActive: {
    color: "#fff",
  },
  // No Results Styles
  noResultsContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  noResultsText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#999",
    marginTop: 12,
  },
  noResultsSubtext: {
    fontSize: 12,
    color: "#bbb",
    marginTop: 4,
  },
  returnItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 1,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  selectedReturnItemRow: {
    backgroundColor: "#e3f2fd",
    borderLeftWidth: 3,
    borderLeftColor: "#2196f3",
  },
  returnItemInfo: {
    flex: 1,
  },
  returnItemText: {
    fontSize: 12,
    color: "#333",
  },
  // Return Category Styles
  returnCategoriesContainer: {
    maxHeight: 150, // Reduced height
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 4,
  },
  returnCategorySection: {
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  returnCategoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: "#f8f9fa",
  },
  returnCategoryTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#495057",
  },
  returnCategoryCount: {
    fontSize: 10,
    color: "#6c757d",
  },
  returnCategoryIcon: {
    fontSize: 14,
    color: "#007AFF",
    fontWeight: "bold",
    width: 16,
    textAlign: "center",
  },
  returnCategoryItems: {
    backgroundColor: "#fff",
  },
  returnCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  checkedReturnCheckbox: {
    backgroundColor: "#2196f3",
    borderColor: "#2196f3",
  },
  checkmark: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  returnDropdownFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  selectAllReturnBtn: {
    backgroundColor: "#6c757d",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  selectAllReturnText: {
    color: "#fff",
    fontSize: 10,
  },
  confirmReturnBtn: {
    backgroundColor: "#dc3545",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  confirmReturnBtnDisabled: {
    backgroundColor: "#ccc",
  },
  confirmReturnBtnText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "bold",
  },
  emptyAssignedSection: {
    alignItems: "center",
    paddingVertical: 60,
    margin: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyAssignedText: {
    fontSize: 16,
    color: "#666",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyAssignedSubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  // Attractive Dropdown Styles
  attractiveDropdown: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  dropdownHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  dropdownHeaderText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
    flex: 1,
  },
  attractiveDropdownList: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    backgroundColor: "#fff",
    marginTop: 8,
    maxHeight: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  dropdownScrollView: {
    maxHeight: 250,
  },
  // Search and Filter Styles
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#333",
    paddingVertical: 4,
  },
  categoryChipsContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    maxHeight: 50,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  categoryChipActive: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  categoryChipText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  categoryChipTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  noResultsContainer: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  noResultsText: {
    fontSize: 14,
    color: "#666",
    marginTop: 12,
    fontWeight: "500",
  },
  noResultsSubtext: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  // Category Dropdown Styles
  categoryDropdownSection: {
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  categoryDropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  categoryHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  categoryHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  categoryDropdownTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#495057",
    textTransform: "capitalize",
    letterSpacing: 0.3,
  },
  categoryDropdownCount: {
    fontSize: 12,
    color: "#6c757d",
    fontWeight: "500",
  },
  categoryDropdownItems: {
    backgroundColor: "#fff",
  },
  // Item Dropdown Styles
  itemDropdownRow: {
    borderBottomWidth: 1,
    borderBottomColor: "#f8f9fa",
  },
  selectedItemDropdownRow: {
    backgroundColor: "#f0f8ff",
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  lastItemInCategory: {
    borderBottomWidth: 0,
  },
  itemDropdownContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  itemDropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  itemDropdownIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
  },
  itemDropdownText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "400",
    flex: 1,
  },
  outOfStockItemRow: {
    backgroundColor: "#f8f9fa",
    opacity: 0.6,
  },
  outOfStockBadge: {
    backgroundColor: "#dc3545",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  outOfStockBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  // Quantity Selector Styles
  quantitySelector: {
    flexDirection: "column",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#f8f9fa",
    borderTopWidth: 1,
    borderTopColor: "#e9ecef",
    gap: 8,
  },
  quantitySelectorHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  quantitySelectorLabel: {
    fontSize: 12,
    color: "#495057",
    fontWeight: "600",
  },
  availableStockText: {
    fontSize: 11,
    color: "#28a745",
    fontWeight: "600",
    backgroundColor: "#d4edda",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
  },
  quantityButtonDisabled: {
    backgroundColor: "#f5f5f5",
    borderColor: "#ccc",
    opacity: 0.5,
  },
  quantityDisplay: {
    fontSize: 18,
    fontWeight: "700",
    color: "#007AFF",
    minWidth: 40,
    textAlign: "center",
  },
  remainingStockContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#dee2e6",
  },
  remainingStockLabel: {
    fontSize: 11,
    color: "#6c757d",
    fontWeight: "500",
  },
  remainingStockValue: {
    fontSize: 12,
    color: "#007AFF",
    fontWeight: "700",
  },
  lowStockWarning: {
    color: "#dc3545",
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  quantityInput: {
    width: 50,
    height: 32,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#ddd",
  },
  maxQuantityText: {
    fontSize: 12,
    color: "#6c757d",
  },
  selectedItemDropdownText: {
    color: "#007AFF",
    fontWeight: "600",
  },
  outOfStockItemText: {
    color: "#999",
    textDecorationLine: "line-through",
  },
  stockQuantityText: {
    fontSize: 11,
    color: "#28a745",
    fontWeight: "500",
    marginTop: 2,
  },
  outOfStockText: {
    color: "#dc3545",
    fontWeight: "600",
  },
  itemInfoContainer: {
    flex: 1,
  },
  itemQuantitySubtext: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  itemDropdownRight: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 12,
    gap: 8,
  },
  itemDropdownCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  checkedItemDropdownCheckbox: {
    backgroundColor: "#007AFF",
    borderColor: "#007AFF",
  },
  // Attractive Return Dropdown Styles
  attractiveReturnDropdown: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 8,
  },
  returnDropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  returnDropdownHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  returnDropdownHeaderText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
    flex: 1,
  },
  attractiveReturnDropdownList: {
    borderWidth: 2,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    backgroundColor: "#fff",
    maxHeight: 300,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  returnDropdownScrollView: {
    maxHeight: 300,
  },
  // Return Category Dropdown Styles
  returnCategoryDropdownSection: {
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  returnCategoryDropdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  returnCategoryHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  returnCategoryHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  returnCategoryDropdownTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#495057",
    textTransform: "capitalize",
    letterSpacing: 0.3,
  },
  returnCategoryDropdownCount: {
    fontSize: 12,
    color: "#6c757d",
    fontWeight: "500",
  },
  returnCategoryDropdownItems: {
    backgroundColor: "#fff",
  },
  // Return Item Dropdown Styles
  returnItemDropdownRow: {
    borderBottomWidth: 1,
    borderBottomColor: "#f8f9fa",
  },
  selectedReturnItemDropdownRow: {
    backgroundColor: "#fff5f5",
    borderLeftWidth: 4,
    borderLeftColor: "#dc3545",
  },
  lastReturnItemInCategory: {
    borderBottomWidth: 0,
  },
  returnItemDropdownContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  returnItemDropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  returnItemDropdownIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
  },
  returnItemDropdownText: {
    fontSize: 15,
    color: "#333",
    fontWeight: "400",
    flex: 1,
  },
  itemNameContainer: {
    flex: 1,
  },
  selectedReturnItemDropdownText: {
    color: "#dc3545",
    fontWeight: "600",
  },
  returnItemDropdownRight: {
    marginLeft: 12,
  },
  returnItemDropdownCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  checkedReturnItemDropdownCheckbox: {
    backgroundColor: "#dc3545",
    borderColor: "#dc3545",
  },
  // Sidebar Styles
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 250,
    backgroundColor: "#2c3e50",
    zIndex: 1000,
    paddingTop: 50,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 999,
  },
  sidebarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  activeSidebarItem: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderLeftWidth: 4,
    borderLeftColor: "#3498db",
  },
  sidebarItemText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 15,
  },
  emptyDropdown: {
    padding: 20,
    alignItems: "center",
  },
  emptyDropdownText: {
    fontSize: 14,
    color: "#999",
    fontWeight: "500",
  },
  emptyDropdownSubtext: {
    fontSize: 12,
    color: "#ccc",
    marginTop: 4,
    textAlign: "center",
  },
  // Return Quantity Input Styles
  returnQuantityInputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f9f9f9",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  returnQuantityLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#333",
  },
  quantityControlContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#ddd",
    overflow: "hidden",
  },
});