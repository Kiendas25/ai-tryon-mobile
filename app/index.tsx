import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/camera" />;
}
