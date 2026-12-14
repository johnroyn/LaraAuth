# React Native + Laravel Mobile Authentication Project Walkthrough

## 1. Project Goal

Create a React Native Expo mobile application that uses this repository's existing Laravel Sanctum API.

The result must include:

- Token-based login and registration
- Persistent mobile session storage
- Protected mobile screens
- Reading database records
- At least two write operations
- Loading indicators
- Pull-to-refresh
- Laravel validation/error feedback
- Stack or Tab navigation
- API documentation
- A working Expo Go demonstration or APK

Do not create a second Laravel backend. Use the existing files in `backend/`.

---

## 2. Recommended Repository Structure

Keep the Laravel project and create the Expo project beside it:

```text
laravel-react-authentication-system/
├── backend/
│   ├── app/
│   ├── routes/api.php
│   └── artisan
├── frontend/                 # Existing web frontend
├── mobile/                   # New Expo application
│   ├── app/
│   ├── src/
│   │   ├── api/axios.ts
│   │   ├── context/AuthContext.tsx
│   │   ├── navigation/AppNavigator.tsx
│   │   ├── components/
│   │   └── screens/
│   ├── app.json
│   └── package.json
├── WALKTHROUGH.md
└── README.md
```

---

## 3. Part A - Run the Existing Laravel API

Open Terminal 1.

```powershell
cd "C:\New folder (2)\laravel-react-authentication-system\backend"
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve --host=0.0.0.0 --port=8000
```

Keep this terminal running.

The API should be available through a browser or device at:

```text
http://YOUR-PC-LAN-IP:8000
```

Do not use `localhost` inside Expo Go on a physical phone. Find the PC LAN address:

```powershell
ipfinder
```

If `ipfinder` is unavailable, use:

```powershell
ipconfig
```

Use the IPv4 address from the active Wi-Fi or Ethernet adapter.

The PC and phone must be connected to the same network.

---

## 4. Verify the Existing API Routes

Open `backend/routes/api.php`.

It already contains:

| Method | Route | Authentication |
|---|---|---|
| POST | `/api/register` | No |
| POST | `/api/login` | No |
| GET | `/api/user` | Bearer token |
| POST | `/api/logout` | Bearer token |

Test login in PowerShell:

```powershell
$body = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

Invoke-RestMethod `
    -Method Post `
    -Uri "http://127.0.0.1:8000/api/login" `
    -Headers @{ Accept = "application/json" } `
    -ContentType "application/json" `
    -Body $body
```

If no test account exists, register first through `/api/register`.

---

## 5. Create the Expo Project

Open Terminal 2.

```powershell
cd "C:\New folder (2)\laravel-react-authentication-system"
npx create-expo-app@latest mobile
cd mobile
npx expo install expo-secure-store @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npx expo install react-native-screens react-native-safe-area-context
npx expo install axios
npx expo install @expo/vector-icons
```

If Expo prompts for TypeScript, choose TypeScript.

---

## 6. Configure the API URL

Create `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
```

Replace `192.168.1.10` with the PC IPv4 address.

For a desktop emulator, Android Emulator usually uses:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000
```

For iOS Simulator, this can work:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

Create `mobile/src/api/axios.ts`.

```typescript
import axios from "axios";
import * as SecureStore from "expo-secure-store";

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("auth_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.log("The session is unauthorized or has expired.");
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## 7. Authentication Context

Create `mobile/src/context/AuthContext.tsx`.

```typescript
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import api from "../api/axios";

export type User = {
  id: number;
  name: string;
  email: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = await SecureStore.getItemAsync("auth_token");
        if (!token) return;

        const response = await api.get("/api/user");
        setUser(response.data.user);
      } catch {
        await SecureStore.deleteItemAsync("auth_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await api.post("/api/login", { email, password });
    await SecureStore.setItemAsync("auth_token", response.data.token);
    setUser(response.data.user);
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string
  ) => {
    const response = await api.post("/api/register", {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    });

    await SecureStore.setItemAsync("auth_token", response.data.token);
    setUser(response.data.user);
  };

  const logout = async () => {
    try {
      await api.post("/api/logout");
    } finally {
      await SecureStore.deleteItemAsync("auth_token");
      setUser(null);
    }
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading]
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
```

Wrap the app in `AuthProvider`. In an Expo Router project, edit `mobile/app/_layout.tsx`.

```typescript
import { Stack } from "expo-router";
import { AuthProvider } from "../src/context/AuthContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  );
}
```

For React Navigation, wrap `AppNavigator` with `AuthProvider` in `mobile/App.tsx` instead.

---

## 8. Login Screen

Create `mobile/src/screens/LoginScreen.tsx`.

```typescript
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";

export default function LoginScreen({ navigation }: any) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        "Unable to connect to the server.";
      Alert.alert("Login failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
      <Text style={{ fontSize: 28, fontWeight: "700", marginBottom: 24 }}>
        Login
      </Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        style={{ borderWidth: 1, borderColor: "#ccc", padding: 14, marginBottom: 12 }}
      />

      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        style={{ borderWidth: 1, borderColor: "#ccc", padding: 14, marginBottom: 16 }}
      />

      <Pressable
        onPress={handleLogin}
        disabled={loading}
        style={{ backgroundColor: "#2563eb", padding: 15, alignItems: "center" }}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={{ color: "#fff", fontWeight: "700" }}>Login</Text>
        )}
      </Pressable>

      <Pressable onPress={() => navigation.navigate("Register")}>
        <Text style={{ textAlign: "center", marginTop: 20, color: "#2563eb" }}>
          Create an account
        </Text>
      </Pressable>
    </View>
  );
}
```

Create `RegisterScreen.tsx` using the same layout and call:

```typescript
await register(name, email, password, passwordConfirmation);
```

Show Laravel field errors using:

```typescript
error.response?.data?.errors?.email?.[0]
```

---

## 9. Navigation

Create `mobile/src/navigation/AppNavigator.tsx`.

```typescript
import React from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import DashboardScreen from "../screens/DashboardScreen";

const AuthStack = createNativeStackNavigator();
const AppTabs = createBottomTabNavigator();

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function AppNavigator() {
  return (
    <AppTabs.Navigator>
      <AppTabs.Screen name="Dashboard" component={DashboardScreen} />
    </AppTabs.Navigator>
  );
}

export default function Navigation() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
```

---

## 10. Dashboard Screen

Create `mobile/src/screens/DashboardScreen.tsx`.

```typescript
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useAuth } from "../context/AuthContext";

export default function DashboardScreen() {
  const { user, logout } = useAuth();

  return (
    <View style={{ flex: 1, padding: 24 }}>
      <Text style={{ fontSize: 24, fontWeight: "700" }}>
        Welcome, {user?.name}
      </Text>
      <Text style={{ marginTop: 8 }}>{user?.email}</Text>

      <Pressable
        onPress={logout}
        style={{
          marginTop: 24,
          backgroundColor: "#dc2626",
          padding: 15,
          alignItems: "center",
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "700" }}>Logout</Text>
      </Pressable>
    </View>
  );
}
```

---

## 11. Add a Database Feature with CRUD

If the project does not already have a main entity, create an example `items` table.

Run:

```powershell
cd backend
php artisan make:migration create_items_table
php artisan make:model Item -c
```

Paste this into the migration:

```php
public function up(): void
{
    Schema::create('items', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->constrained()->cascadeOnDelete();
        $table->string('title');
        $table->text('description')->nullable();
        $table->timestamps();
    });
}
```

Do not forget to import the schema classes at the top:

```php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
```

Run:

```powershell
php artisan migrate
```

Replace `Item` with the entity relevant to the group's original project, such as task, booking, product, entry, or report.

---

## 12. Add Protected Item Routes

Paste these imports and routes into `backend/routes/api.php`:

```php
use App\Http\Controllers\ItemController;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/items', [ItemController::class, 'index']);
    Route::post('/items', [ItemController::class, 'store']);
    Route::get('/items/{item}', [ItemController::class, 'show']);
    Route::put('/items/{item}', [ItemController::class, 'update']);
    Route::delete('/items/{item}', [ItemController::class, 'destroy']);
});
```

Keep the existing `/user` and `/logout` routes in the same protected route group.

---

## 13. Create the Item Controller

Run:

```powershell
php artisan make:controller ItemController
```

Paste this into `backend/app/Http/Controllers/ItemController.php`:

```php
<?php

namespace App\Http\Controllers;

use App\Models\Item;
use Illuminate\Http\Request;

class ItemController extends Controller
{
    public function index(Request $request)
    {
        return response()->json([
            'items' => $request->user()
                ->items()
                ->latest()
                ->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $item = $request->user()->items()->create($validated);

        return response()->json([
            'message' => 'Item created successfully.',
            'item' => $item,
        ], 201);
    }

    public function show(Request $request, Item $item)
    {
        $this->authorizeItem($request, $item);

        return response()->json(['item' => $item]);
    }

    public function update(Request $request, Item $item)
    {
        $this->authorizeItem($request, $item);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
        ]);

        $item->update($validated);

        return response()->json([
            'message' => 'Item updated successfully.',
            'item' => $item,
        ]);
    }

    public function destroy(Request $request, Item $item)
    {
        $this->authorizeItem($request, $item);

        $item->delete();

        return response()->json([
            'message' => 'Item deleted successfully.',
        ]);
    }

    private function authorizeItem(Request $request, Item $item): void
    {
        abort_if(
            $item->user_id !== $request->user()->id,
            403,
            'You do not own this item.'
        );
    }
}
```

Add this to `backend/app/Models/Item.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Item extends Model
{
    protected $fillable = ['title', 'description'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
```

Add this to `backend/app/Models/User.php`:

```php
use Illuminate\Database\Eloquent\Relations\HasMany;

public function items(): HasMany
{
    return $this->hasMany(Item::class);
}
```

Place the method beside the existing User methods.

---

## 14. Mobile Read and Refresh Screen

Create `mobile/src/screens/ItemsScreen.tsx`.

```typescript
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from "react-native";
import api from "../api/axios";

type Item = {
  id: number;
  title: string;
  description?: string;
};

export default function ItemsScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    setError("");

    try {
      const response = await api.get("/api/items");
      setItems(response.data.items);
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Unable to load items."
      );
    }
  }, []);

  useEffect(() => {
    const initialLoad = async () => {
      await loadItems();
      setLoading(false);
    };

    initialLoad();
  }, [loadItems]);

  const refresh = async () => {
    setRefreshing(true);
    await loadItems();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={{ padding: 16 }}
      data={items}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} />
      }
      ListEmptyComponent={
        <Text>{error || "No items have been added yet."}</Text>
      }
      renderItem={({ item }) => (
        <View
          style={{
            borderWidth: 1,
            borderColor: "#ddd",
            borderRadius: 8,
            padding: 16,
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: "700" }}>
            {item.title}
          </Text>
          {item.description ? (
            <Text style={{ marginTop: 6 }}>{item.description}</Text>
          ) : null}
        </View>
      )}
    />
  );
}
```

Add this screen to the bottom tabs:

```typescript
import ItemsScreen from "../screens/ItemsScreen";

<AppTabs.Screen name="Items" component={ItemsScreen} />
```

---

## 15. Mobile Create Operation

Create a form or modal that sends:

```typescript
await api.post("/api/items", {
  title,
  description,
});
```

On success:

```typescript
Alert.alert("Success", "Item created successfully.");
```

For Laravel validation errors:

```typescript
if (error.response?.status === 422) {
  const validationErrors = error.response.data.errors;
  const titleError = validationErrors?.title?.[0];
  const descriptionError = validationErrors?.description?.[0];
  Alert.alert("Check the form", titleError || descriptionError || "Invalid data.");
}
```

After success, call `loadItems()` or navigate back and refresh.

---

## 16. Mobile Update and Delete Operations

Update:

```typescript
await api.put(`/api/items/${itemId}`, {
  title,
  description,
});
```

Delete:

```typescript
await api.delete(`/api/items/${itemId}`);
```

Before deletion, show a confirmation:

```typescript
import { Alert } from "react-native";

Alert.alert(
  "Delete item",
  "Are you sure?",
  [
    { text: "Cancel", style: "cancel" },
    {
      text: "Delete",
      style: "destructive",
      onPress: async () => {
        await api.delete(`/api/items/${itemId}`);
        await loadItems();
      },
    },
  ]
);
```

The project satisfies the write-operation requirement by create plus update or delete.

---

## 17. API Documentation Section

Add this table to `README.md`:

| Method | Endpoint | Payload | Authorization |
|---|---|---|---|
| POST | `/api/register` | `name`, `email`, `password`, `password_confirmation` | None |
| POST | `/api/login` | `email`, `password` | None |
| GET | `/api/user` | None | `Bearer <token>` |
| POST | `/api/logout` | None | `Bearer <token>` |
| GET | `/api/items` | None | `Bearer <token>` |
| POST | `/api/items` | `title`, `description` | `Bearer <token>` |
| GET | `/api/items/{id}` | None | `Bearer <token>` |
| PUT | `/api/items/{id}` | `title`, `description` | `Bearer <token>` |
| DELETE | `/api/items/{id}` | None | `Bearer <token>` |

Authentication header:

```http
Authorization: Bearer <sanctum-token>
Accept: application/json
Content-Type: application/json
```

---

## 18. 6-Member Execution Plan

### Member 1 - Team Lead and Navigation

- Create the Expo project.
- Build the Stack/Tab navigation.
- Review pull requests.
- Integrate shared UI components.
- Prepare the final demo script.

### Member 2 - Laravel API

- Verify Sanctum and API routes.
- Add protected resource routes.
- Create the migration, model, and controller.
- Protect records so users can access only their own data.
- Check JSON validation responses.

### Member 3 - Authentication

- Create `AuthContext.tsx`.
- Create login and registration screens.
- Save the Sanctum token in SecureStore.
- Restore sessions on app launch.
- Implement logout and expired-session handling.

### Member 4 - Read/Detail Features

- Create the list and detail screens.
- Add loading indicators.
- Add pull-to-refresh.
- Implement empty and network-error states.
- Add navigation to item details.

### Member 5 - Write Features

- Create the create form.
- Create update or delete actions.
- Display Laravel validation errors.
- Disable submit buttons while requests are pending.
- Refresh data after successful operations.

### Member 6 - Testing and Documentation

- Test on Expo Go or build an APK.
- Test success and failure cases.
- Complete `README.md`.
- Record API endpoints and payloads.
- Take screenshots for presentation.
- Create the final demonstration video or notes.

---

## 19. Testing Checklist

Run the Laravel server before testing:

```powershell
cd backend
php artisan serve --host=0.0.0.0 --port=8000
```

Run Expo:

```powershell
cd mobile
npx expo start
```

Confirm:

- [ ] A new user can register.
- [ ] Login creates a token.
- [ ] Restarting the app restores the session.
- [ ] `/api/user` works with the stored token.
- [ ] Logout removes the token.
- [ ] The list screen loads database data.
- [ ] Pull-to-refresh reloads data.
- [ ] A record can be created.
- [ ] A record can be updated or deleted.
- [ ] A blank title shows Laravel validation feedback.
- [ ] Network failure shows a readable error.
- [ ] Protected screens cannot be opened without login.
- [ ] One user cannot view or change another user's record.
- [ ] The APK or Expo demonstration works on a physical phone.

---

## 20. Final Submission Checklist

- [ ] Source code pushed to GitHub.
- [ ] `backend/` contains Laravel API updates.
- [ ] `mobile/` contains the Expo application.
- [ ] `.env` files are not committed.
- [ ] `README.md` includes installation steps.
- [ ] `README.md` includes all API endpoints.
- [ ] Sanctum bearer authentication is documented.
- [ ] App was tested on a physical device or emulator.
- [ ] Demo video or APK is ready.
- [ ] Screenshots show login, list, create/update/delete, and errors.
