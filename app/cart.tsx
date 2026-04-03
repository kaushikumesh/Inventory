import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface CartItem {
  id: number;
  item_id: number;
  item_name: string;
  category: string;
  status: string;
  assigned_at: string | null;
  assembly_id: number;
}

interface CartInfo {
  assembly_id: number;
  user_id: string;
  location_name: string;
  created_at: string | null;
  total_items: number;
}

export default function Cart() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // Get assembly_id from params (passed from assign screen)
  const assemblyId = params.assembly_id as string;
  const userName = params.user || params.name || "user1";
  
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartInfo, setCartInfo] = useState<CartInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [returnLoading, setReturnLoading] = useState<number | null>(null);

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

  useEffect(() => {
    if (assemblyId) {
      fetchCartData();
    }
  }, [assemblyId]);

  const fetchCartData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_ENDPOINTS.GET_CART}/${assemblyId}`);
      const data = await response.json();
      
      console.log("Cart data response:", data);
      
      if (data.success) {
        // Backend returns items, not cart_items
        setCartItems(data.items || []);
        
        // Set cart info from the response
        if (data.cart_info) {
          setCartInfo({
            assembly_id: data.cart_info.assembly_id,
            user_id: userName,
            location_name: data.cart_info.location_name,
            created_at: data.cart_info.created_at,
            total_items: data.cart_info.total_items || data.items?.length || 0
          });
        }
      } else {
        Alert.alert("Error", data.message || "Failed to load cart");
      }
    } catch (error) {
      console.error("Cart fetch error:", error);
      Alert.alert("Error", "Network error while loading cart");
    } finally {
      setLoading(false);
    }
  };

  const handleReturnItem = async (itemId: number, itemName: string) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Produce "${itemName}"?`);
      if (!confirmed) return;
    } else {
      Alert.alert(
        "Confirm Production",
        `Are you sure you want to produce "${itemName}"?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Produce", style: "destructive", onPress: () => performReturn(itemId) },
        ]
      );
      return;
    }
    
    performReturn(itemId);
  };

  const performReturn = async (itemId: number) => {
    setReturnLoading(itemId);
    try {
      console.log("=== RETURN ITEM DEBUG ===");
      console.log("Item ID:", itemId);
      console.log("Assembly ID:", assemblyId);
      
      const response = await fetch(API_ENDPOINTS.RETURN_ITEM, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: itemId,
          assembly_id: parseInt(assemblyId), // Ensure it's a number
        }),
      });

      const data = await response.json();
      console.log("Return response:", data);
      
      if (data.success) {
        // Remove item from cart or update status
        setCartItems(cartItems.filter(item => item.item_id !== itemId));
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

  const handleReturnAll = async () => {
    if (cartItems.length === 0) return;

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Produce all ${cartItems.length} items?`);
      if (!confirmed) return;
    } else {
      Alert.alert(
        "Confirm Produce All",
        `Are you sure you want to produce all ${cartItems.length} items?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Produce All", style: "destructive", onPress: performReturnAll },
        ]
      );
      return;
    }
    
    performReturnAll();
  };

  const performReturnAll = async () => {
    setLoading(true);
    try {
      console.log("=== RETURN ALL DEBUG ===");
      console.log("Assembly ID:", assemblyId);
      
      const response = await fetch(API_ENDPOINTS.RETURN_ALL_ITEMS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assembly_id: parseInt(assemblyId), // Ensure it's a number
        }),
      });

      const data = await response.json();
      console.log("Return all response:", data);
      
      if (data.success) {
        setCartItems([]);
        Alert.alert("Success", "All items produced successfully", [
          { text: "OK", onPress: () => router.back() }
        ]);
      } else {
        Alert.alert("Error", data.message || "Failed to produce items");
      }
    } catch (error) {
      console.error("Return all error:", error);
      Alert.alert("Error", "Network error");
    } finally {
      setLoading(false);
    }
  };

  const renderCartItem = ({ item }: { item: CartItem }) => (
    <View style={styles.cartItem}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.item_name}</Text>
        <Text style={styles.itemCategory}>Category: {item.category}</Text>
        <Text style={styles.itemStatus}>Status: {item.status}</Text>
        <Text style={styles.itemTime}>
          Issued: {formatDate(item.assigned_at)}
        </Text>
      </View>
      
      <TouchableOpacity
        style={[styles.returnBtn, returnLoading === item.item_id && styles.returnBtnDisabled]}
        onPress={() => handleReturnItem(item.item_id, item.item_name)}
        disabled={returnLoading === item.item_id}
      >
        {returnLoading === item.item_id ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="return-up-back" size={16} color="#fff" />
            <Text style={styles.returnBtnText}>Produce</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  if (loading && cartItems.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cart</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading cart...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cart</Text>
        <TouchableOpacity onPress={fetchCartData}>
          <Ionicons name="refresh" size={20} color="#333" />
        </TouchableOpacity>
      </View>

      {/* Cart Info */}
      {cartInfo && (
        <View style={styles.cartInfoCard}>
          <View style={styles.cartInfoHeader}>
            <Ionicons name="basket" size={24} color="#007AFF" />
            <Text style={styles.cartInfoTitle}>Issue Details</Text>
          </View>
          
          <View style={styles.cartInfoRow}>
            <Text style={styles.cartInfoLabel}>User:</Text>
            <Text style={styles.cartInfoValue}>{userName}</Text>
          </View>
          
          <View style={styles.cartInfoRow}>
            <Text style={styles.cartInfoLabel}>Location:</Text>
            <Text style={styles.cartInfoValue}>{cartInfo.location_name}</Text>
          </View>
          
          <View style={styles.cartInfoRow}>
            <Text style={styles.cartInfoLabel}>Items:</Text>
            <Text style={styles.cartInfoValue}>{cartItems.length} assigned</Text>
          </View>
          
          <View style={styles.cartInfoRow}>
            <Text style={styles.cartInfoLabel}>Created:</Text>
            <Text style={styles.cartInfoValue}>
              {formatDate(cartInfo.created_at)}
            </Text>
          </View>
        </View>
      )}

      {/* Cart Items */}
      {cartItems.length === 0 ? (
        <View style={styles.emptyCart}>
          <Ionicons name="basket-outline" size={80} color="#ccc" />
          <Text style={styles.emptyText}>Cart is empty</Text>
          <Text style={styles.emptySubtext}>All items have been produced</Text>
        </View>
      ) : (
        <>
          <View style={styles.cartHeader}>
            <Text style={styles.cartTitle}>Issued Items ({cartItems.length})</Text>
            <TouchableOpacity 
              style={styles.returnAllBtn}
              onPress={handleReturnAll}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="return-up-back" size={16} color="#fff" />
                  <Text style={styles.returnAllText}>Produce All</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <FlatList
            data={cartItems}
            renderItem={renderCartItem}
            keyExtractor={(item) => `${item.id}-${item.item_id}`}
            style={styles.cartList}
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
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
  cartInfoCard: {
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cartInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  cartInfoTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 8,
  },
  cartInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cartInfoLabel: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  cartInfoValue: {
    fontSize: 14,
    color: "#333",
    fontWeight: "600",
  },
  cartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cartTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  returnAllBtn: {
    backgroundColor: "#dc3545",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  returnAllText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  cartList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  cartItem: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  itemCategory: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  itemStatus: {
    fontSize: 12,
    color: "#28a745",
    fontWeight: "600",
    marginBottom: 2,
  },
  itemTime: {
    fontSize: 12,
    color: "#999",
  },
  returnBtn: {
    backgroundColor: "#dc3545",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
    marginLeft: 12,
  },
  returnBtnDisabled: {
    backgroundColor: "#ccc",
  },
  returnBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyCart: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 8,
  },
});