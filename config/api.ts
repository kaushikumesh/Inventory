// API Configuration - Phone ke liye setup

// Aapka computer IP: 192.168.1.19
// Phone aur computer SAME WiFi pe hone chahiye!

export const API_BASE_URL = "http://192.168.1.19:3000";

export const API_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/api/login`,
  PARSE_EXCEL: `${API_BASE_URL}/api/parse-excel`,
  UPLOAD_EXCEL: `${API_BASE_URL}/api/upload-excel-json`,
  UPLOAD_ITEMS: `${API_BASE_URL}/api/upload-items`,
  
  // Item Master CRUD APIs
  ADD_ITEM: `${API_BASE_URL}/api/add-item`,
  GET_ITEMS: `${API_BASE_URL}/api/get-items`,
  GET_ITEM: `${API_BASE_URL}/api/get-item`,
  UPDATE_ITEM: `${API_BASE_URL}/api/update-item`,
  DELETE_ITEM: `${API_BASE_URL}/api/delete-item`,
  
  // Unit Master CRUD APIs
  ADD_UNIT: `${API_BASE_URL}/api/add-unit`,
  GET_UNITS: `${API_BASE_URL}/api/get-units`,
  GET_UNIT: `${API_BASE_URL}/api/get-unit`,
  UPDATE_UNIT: `${API_BASE_URL}/api/update-unit`,
  DELETE_UNIT: `${API_BASE_URL}/api/delete-unit`,
  
  // Location Master CRUD APIs
  PARSE_EXCEL_LOCATION: `${API_BASE_URL}/api/parse-excel-location`,
  UPLOAD_LOCATIONS: `${API_BASE_URL}/api/upload-locations`,
  ADD_LOCATION: `${API_BASE_URL}/api/add-location`,
  GET_LOCATIONS: `${API_BASE_URL}/api/get-locations`,
  GET_LOCATION: `${API_BASE_URL}/api/get-location`,
  UPDATE_LOCATION: `${API_BASE_URL}/api/update-location`,
  DELETE_LOCATION: `${API_BASE_URL}/api/delete-location`,
  
  // New Process APIs
  PROCESS_ITEM: `${API_BASE_URL}/api/process-item`,
  ASSIGNING: `${API_BASE_URL}/api/assigning`,
  GET_ASSIGNING: `${API_BASE_URL}/api/get-assigning`,
  RETURNING: `${API_BASE_URL}/api/returning`,
  FULL_HISTORY: `${API_BASE_URL}/api/full-history`,
  GET_ASSIGNMENTS: `${API_BASE_URL}/api/get-assignments`,
  GET_ASSIGNED_ITEMS: `${API_BASE_URL}/api/get-assigned-items`,
  GET_ASSEMBLY_RECORDS: `${API_BASE_URL}/api/get-assembly-records`,
  GET_INVENTORY_MOVEMENTS: `${API_BASE_URL}/api/get-inventory-movements`,
  
  // Cart/Return APIs
  GET_CART: `${API_BASE_URL}/api/get-cart`, // /:assembly_id
  RETURN_ITEM: `${API_BASE_URL}/api/return-item`,
  RETURN_ALL_ITEMS: `${API_BASE_URL}/api/return-all-items`,
  FETCH_ID: `${API_BASE_URL}/api/fetch_item_id`,
  
  // History API
  GET_HISTORY: `${API_BASE_URL}/api/get-history`,
  
  // Item Ledger APIs
  GENERATE_ITEM_LEDGER: `${API_BASE_URL}/api/item-ledger/generate`,
  GET_ITEM_LEDGER: `${API_BASE_URL}/api/item-ledger`,
  
  // User Management APIs
  GET_USERS: `${API_BASE_URL}/api/users`,
  ADD_USER: `${API_BASE_URL}/api/users`,
  UPDATE_USER: `${API_BASE_URL}/api/users`, // /:id
  DELETE_USER: `${API_BASE_URL}/api/users`, // /:id
  DELETE_USER_POST: `${API_BASE_URL}/api/users/delete`, // /:id
  
  // Stock Management APIs
  GET_STOCK: `${API_BASE_URL}/api/stock`,
  ADD_STOCK: `${API_BASE_URL}/api/stock`,
  UPDATE_STOCK: `${API_BASE_URL}/api/stock`, // /:id
  DELETE_STOCK: `${API_BASE_URL}/api/stock`, // /:id
  GET_STOCK_BY_ITEM: `${API_BASE_URL}/api/stock/item`, // /:item_id
  GET_LOW_STOCK: `${API_BASE_URL}/api/stock/low-stock`,
  GET_STOCK_SUMMARY: `${API_BASE_URL}/api/stock/summary`,
  BULK_UPDATE_STOCK: `${API_BASE_URL}/api/stock/bulk-update`,
  GET_INVENTORY_SUMMARY: `${API_BASE_URL}/api/inventory-summary`,
  
  GET_INVENTORY: `${API_BASE_URL}/api/inventory`,
  GET_MOVEMENT_HISTORY: `${API_BASE_URL}/api/movement-history`,
  GET_USER_ASSIGNMENT_SUMMARY: `${API_BASE_URL}/api/user-assignment-summary`,
  
  // Stock Movement APIs
  CONSUME_STOCK: `${API_BASE_URL}/api/stock/consume`,
  PRODUCE_STOCK: `${API_BASE_URL}/api/stock/produce`,
  
  // Production Report APIs
  ADD_PRODUCTION_REPORT: `${API_BASE_URL}/api/production-report`,
  GET_PRODUCTION_REPORT: `${API_BASE_URL}/api/production-report`,
  
  // Production APIs
  CREATE_PRODUCTION: `${API_BASE_URL}/api/production`,
  ADD_PRODUCTION_ITEMS: `${API_BASE_URL}/api/production`, // /:id/items
  SAVE_PRODUCTION: `${API_BASE_URL}/api/production/save`,
  GET_PRODUCTIONS: `${API_BASE_URL}/api/production`,
  GET_PRODUCTION: `${API_BASE_URL}/api/production`, // /:id
  RETURN_WITH_PRODUCTION: `${API_BASE_URL}/api/return-with-production`,
  GET_USER_PRODUCTIONS: `${API_BASE_URL}/api/user-productions`,
  
};
