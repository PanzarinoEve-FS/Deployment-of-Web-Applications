import { StackActions, useLinkProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import FormButton from '@/components/forms/FormButton';
import { FormActions } from '@/components/forms/FormActions';
import FormPage from '@/components/forms/FormPage';
import TextField, { type TextFieldInput } from '@/components/forms/TextField';
import Notice from '@/components/Notice';
import { colors, fonts } from '@/constants/theme';
import { screenTitle, type RootStackParamList } from '@/navigation/routes';
import { errorText } from '@/utils/request';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

/**
 * Log in, like the CRUD app's Login page: POST /auth/signin with a username (or email) and password.
 * Once it works, the screen that sent you here opens (with the same params), or else the one you came from.
 */
export default function LoginScreen({ navigation, route }: Props) {
  const { status, notice, login, clearNotice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextFieldInput>(null);
  const from = route.params?.from;

  // Logged in (just now, or already when this screen opened): leave this screen.
  // On to the screen that sent you here, or else back to where you were.
  useEffect(() => {
    if (status !== 'authenticated') return;
    if (from) navigation.dispatch(StackActions.replace(from.screen, from.params));
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.dispatch(StackActions.replace('Home'));
  }, [status, from, navigation]);

  // The screen that sent you here, like "Color Pallettes, page 2".
  const wanted = from ? screenTitle({ name: from.screen, params: from.params }) : null;

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) {
      setError('Enter your username (or email) and your password.');
      return;
    }
    setError('');
    clearNotice();
    setBusy(true);
    try {
      const result = await login(username, password);
      if (!result.ok) setError(result.message || `The server answered with ${result.status}`);
    } catch (problem) {
      setError(errorText(problem));
    }
    setBusy(false);
  };

  return (
    <FormPage
      title="Log in"
      intro={
        wanted
          ? `${wanted} needs a login. Log in, and it opens next.`
          : 'Log in to see your own pallettes and colors, the users, and your profile. Geo Data works without a login.'
      }
    >
      {notice ? <Notice notice={{ type: 'info', text: notice }} /> : null}
      <TextField
        label="Username or email"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        // The keyboard's Next key moves on to Password, and the keyboard stays up.
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Notice notice={error ? { type: 'error', text: error } : null} />
      <FormActions>
        <FormButton label={busy ? 'Logging in…' : 'Log in'} onPress={submit} disabled={busy} />
      </FormActions>
      <Text style={styles.text}>
        New here? <AccountLink screen="Register" label="Create an account" />
      </Text>
      <Text style={styles.text}>
        Demo account: <Text style={styles.code}>eve</Text> / <Text style={styles.code}>password123</Text>
      </Text>
    </FormPage>
  );
}

/** A link in a line of text, to Log in or Create an account. It replaces this screen, so Back skips it. */
export function AccountLink({ screen, label }: { screen: 'Login' | 'Register'; label: string }) {
  const link = useLinkProps<RootStackParamList>({ screen, action: StackActions.replace(screen) });
  return (
    <Text {...link} style={styles.link}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.text,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  link: {
    fontFamily: fonts.ui,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  code: {
    fontFamily: fonts.code,
    fontSize: 14,
  },
});
