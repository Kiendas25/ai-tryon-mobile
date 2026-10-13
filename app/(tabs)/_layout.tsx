import { Tabs } from 'expo-router';
import { Camera, Heart, Sparkle, Images, User } from 'phosphor-react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#ec4899',
        tabBarInactiveTintColor: '#6b5e68',
        tabBarStyle: {
          backgroundColor: '#fffafc',
          borderTopWidth: 1,
          borderTopColor: '#f3e5eb',
          height: 84,
          paddingBottom: 12,
          paddingTop: 8,
          position: 'absolute',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="camera"
        options={{
          tabBarLabel: 'Camera',
          tabBarIcon: ({ color, size, focused }) => (
            <Camera size={size} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="wardrobe"
        options={{
          tabBarLabel: 'Wardrobe',
          tabBarIcon: ({ color, size, focused }) => (
            <Heart size={size} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="digitize"
        options={{
          tabBarLabel: 'Digitize',
          tabBarIcon: ({ color, size, focused }) => (
            <Sparkle size={size} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ color, size, focused }) => (
            <Images size={size} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <User size={size} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
    </Tabs>
  );
}
