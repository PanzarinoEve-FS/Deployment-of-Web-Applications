import { StackActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import FormButton from '@/components/forms/FormButton';
import { FormActions } from '@/components/forms/FormActions';
import FormPage from '@/components/forms/FormPage';
import TextField from '@/components/forms/TextField';
import Notice from '@/components/Notice';
import { colors, fonts } from '@/constants/theme';
import type { RootStackParamList } from '@/navigation/routes';
import { errorText } from '@/utils/request';
import { checkUser, isValid, serverFieldErrors, type FieldErrors, type UserForm } from '@/utils/validation';

import { AccountLink } from './LoginScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'Register'>;

const EMPTY: UserForm = { fname: '', lname: '', email: '', username: '', password: '', confirmPassword: '' };

/**
 * Create an account, like the CRUD app's Register page.
 * It sends POST /auth/signup, which makes the account and logs in as it, and opens Profile with a welcome.
 */
export default function RegisterScreen({ navigation }: Props) {
  const { status, register } = useAuth();
  const { width } = useWindowDimensions();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // True once this screen made the account, so Profile opens with a welcome.
  const registered = useRef(false);

  useEffect(() => {
    if (status !== 'authenticated') return;
    // Just made: Profile takes this screen's place, so Back doesn't come here.
    if (registered.current) navigation.dispatch(StackActions.replace('Profile', { welcome: true }));
    // Already logged in when this screen opened: go back.
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.dispatch(StackActions.replace('Home'));
  }, [status, navigation]);

  // Changing a field takes its red message away.
  const set = (field: keyof UserForm, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => {
      const { [field]: _gone, ...rest } = current;
      return rest;
    });
  };

  const submit = async () => {
    if (busy) return;
    setError('');
    const found = checkUser(form);
    setErrors(found);
    if (!isValid(found)) return;

    setBusy(true);
    // Text is trimmed. The password is sent just as it was typed, and the confirm box isn't sent.
    const account = {
      fname: form.fname.trim(),
      lname: form.lname.trim(),
      email: form.email.trim(),
      username: form.username.trim(),
      password: form.password,
    };
    try {
      registered.current = true;
      const { result, logInNext } = await register(account);
      if (logInNext) {
        // The account was made, but the answer had no login token.
        // Log in takes this screen's place, says so, and opens Profile once it works.
        navigation.dispatch(StackActions.replace('Login', { from: { screen: 'Profile' } }));
        return;
      }
      if (!result.ok) {
        registered.current = false;
        setErrors(serverFieldErrors(result.errors));
        setError(result.message || `The server answered with ${result.status}`);
      }
    } catch (problem) {
      registered.current = false;
      setError(errorText(problem));
    }
    setBusy(false);
  };

  // First and last name side by side, once there's room.
  const wide = width >= 480;

  return (
    <FormPage title="Create an account" intro="Your password is hashed on the server, and never sent back.">
      <View style={wide ? styles.row : styles.column}>
        <View style={wide ? styles.half : undefined}>
          <TextField
            label="First name"
            error={errors.fname}
            value={form.fname}
            onChangeText={value => set('fname', value)}
            autoComplete="given-name"
            textContentType="givenName"
          />
        </View>
        <View style={wide ? styles.half : undefined}>
          <TextField
            label="Last name"
            error={errors.lname}
            value={form.lname}
            onChangeText={value => set('lname', value)}
            autoComplete="family-name"
            textContentType="familyName"
          />
        </View>
      </View>
      <TextField
        label="Email"
        error={errors.email}
        value={form.email}
        onChangeText={value => set('email', value)}
        keyboardType="email-address"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <TextField
        label="Username"
        hint="3 to 30 letters, numbers, dots, dashes or underscores"
        error={errors.username}
        value={form.username}
        onChangeText={value => set('username', value)}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
      />
      <TextField
        label="Password"
        hint="At least 6 characters"
        error={errors.password}
        value={form.password}
        onChangeText={value => set('password', value)}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label="Confirm password"
        error={errors.confirmPassword}
        value={form.confirmPassword}
        onChangeText={value => set('confirmPassword', value)}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Notice notice={error ? { type: 'error', text: error } : null} />
      <FormActions>
        <FormButton label={busy ? 'Creating your account…' : 'Create account'} onPress={submit} disabled={busy} />
      </FormActions>
      <Text style={styles.text}>
        Already have an account? <AccountLink screen="Login" label="Log in" />
      </Text>
    </FormPage>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  column: {
    gap: 20,
  },
  half: {
    flex: 1,
  },
  text: {
    fontFamily: fonts.text,
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
});
