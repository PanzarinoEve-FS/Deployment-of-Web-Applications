import { StackActions, useLinkProps, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useId, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import Swatch from '@/components/cards/Swatch';
import ChoiceChips from '@/components/forms/ChoiceChips';
import { describedBy, fieldStyles, PLACEHOLDER_COLOR } from '@/components/forms/fieldStyles';
import FormButton from '@/components/forms/FormButton';
import { FormActions, LoadFirst } from '@/components/forms/FormActions';
import FormPage from '@/components/forms/FormPage';
import OpacityField from '@/components/forms/OpacityField';
import TextField from '@/components/forms/TextField';
import Notice from '@/components/Notice';
import { API_URL } from '@/constants/api';
import { COLOR_TYPES, isColorType, NEW_HEX } from '@/constants/colorTypes';
import { colors, fonts } from '@/constants/theme';
import { useApi } from '@/hooks/useApi';
import { fieldLines, useChanges, type Notice as NoticeData } from '@/hooks/useChanges';
import { useOffline } from '@/hooks/useOffline';
import { usePalletteNames } from '@/hooks/usePalletteNames';
import type { RootStackParamList } from '@/navigation/routes';
import { asObject, toHex, toText, type JsonObject } from '@/utils/format';
import { errorText, resultText, sendJson } from '@/utils/request';
import {
  checkColor,
  fixMessage,
  isValid,
  serverFieldErrors,
  type ColorForm,
  type FieldErrors,
} from '@/utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'ColorForm'>;

/** The 10 color types as chips, each with its dot. */
const TYPE_CHOICES = COLOR_TYPES.map(type => ({ value: type.value, label: type.value, dot: type.dot }));

/** A color from the API as the form's values. Its pallette comes as a whole object, or just its _id. */
function toForm(color: JsonObject): ColorForm {
  const types: unknown[] = Array.isArray(color.colorType) ? color.colorType : [color.colorType];
  const pallette = asObject(color.pallette);
  return {
    name: toText(color.name),
    colorType: [...new Set(types.map(type => toText(type).trim().toLowerCase()))].filter(isColorType),
    hexcode: toText(color.hexcode) || NEW_HEX,
    opacity: toText(color.opacity ?? 100),
    pallette: pallette ? toText(pallette._id) : toText(color.pallette),
  };
}

/** Reads { data: { …the color } }. */
function readColor(body: JsonObject | null): ColorForm {
  return toForm(asObject(body?.data) ?? {});
}

/**
 * The color form, like the CRUD app's ColorForm.
 * - From "+ New color": empty, and Create color sends POST /colors.
 * - From a card's Edit: filled in, and Save changes sends PUT /colors/<id>.
 */
export default function ColorFormScreen({ route }: Props) {
  const id = route.params?.id;
  if (!id) {
    // A new color starts in the pallette the list was showing, if it was showing one.
    const initial = {
      name: '',
      colorType: [],
      hexcode: NEW_HEX,
      opacity: '100',
      pallette: route.params?.pallette ?? '',
    };
    return (
      <FormPage title="New color" intro="Fill it in, then press Create color. That sends POST /colors.">
        <ColorFields initial={initial} />
      </FormPage>
    );
  }
  return (
    <FormPage title="Edit color" intro={`Change anything, then press Save changes. That sends PUT /colors/${id}.`}>
      <EditColor id={id} />
    </FormPage>
  );
}

/** Loads the color (GET /colors/<id>), then shows the form filled in. */
function EditColor({ id }: { id: string }) {
  const { state, retry } = useApi(`${API_URL}/colors/${encodeURIComponent(id)}`, readColor);
  return (
    <LoadFirst state={state} retry={retry} loading="Loading the color…" failed="Could not load the color">
      {color => <ColorFields id={id} initial={color} />}
    </LoadFirst>
  );
}

function ColorFields({ id, initial }: { id?: string; initial: ColorForm }) {
  const navigation = useNavigation();
  const { changed, showNotice } = useChanges();
  const pallettes = usePalletteNames();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<NoticeData | null>(null);
  const [saving, setSaving] = useState(false);

  // Changing a field takes its red message away.
  const set = <K extends keyof ColorForm>(field: K, value: ColorForm[K]) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => {
      const { [field]: _gone, ...rest } = current;
      return rest;
    });
  };

  // 1 or 2 types: a third can't be picked until one is unpicked.
  const toggleType = (type: string) => {
    if (form.colorType.includes(type))
      set(
        'colorType',
        form.colorType.filter(item => item !== type),
      );
    else if (form.colorType.length < 2) set('colorType', [...form.colorType, type]);
  };

  // Back to the list underneath, which loads again. After a save, the list shows the message.
  // Opened from another screen, it just goes back there, since a message left for the Colors list
  // would only turn up later, out of place.
  const leave = (message?: NoticeData) => {
    const state = navigation.getState();
    const below = state && state.index > 0 ? state.routes[state.index - 1] : undefined;
    if (message && (!below || below.name === 'Colors')) showNotice('Colors', message);
    if (below) navigation.goBack();
    else navigation.dispatch(StackActions.replace('Colors'));
  };

  const save = async () => {
    const found = checkColor(form);
    setErrors(found);
    if (!isValid(found)) {
      setNotice(null);
      return;
    }

    setSaving(true);
    setNotice(null);
    // Every field is sent, like the CRUD app. Opacity goes as a number.
    const body = {
      name: form.name.trim(),
      colorType: form.colorType,
      hexcode: form.hexcode.trim(),
      opacity: Number(form.opacity),
      pallette: form.pallette,
    };
    try {
      const result = await sendJson(id ? 'PUT' : 'POST', id ? `colors/${id}` : 'colors', body);
      if (result.ok) {
        changed();
        leave({ type: 'success', text: resultText(result) });
        return;
      }
      // The API's messages go under their fields. It names a type "colorType.0", which goes under Color types.
      setErrors(serverFieldErrors(result.errors));
      setNotice({ type: 'error', text: resultText(result), fields: fieldLines(result.errors) });
    } catch (error) {
      setNotice({ type: 'error', text: errorText(error) });
    }
    setSaving(false);
  };

  const hex = toHex(form.hexcode);
  const hexNoteId = `${useId()}-hex-note`;

  return (
    <>
      {/* How the color looks, as it's typed. */}
      <View style={styles.preview}>
        <Swatch hexcode={form.hexcode} opacity={form.opacity} size="large" />
        <Text style={styles.previewText}>
          {form.name.trim() || 'Untitled color'} · {hex ? hex.toUpperCase() : 'no color yet'} · {form.opacity || '?'}%
        </Text>
      </View>

      <TextField
        label="Name"
        hint="Up to 20 characters"
        error={errors.name}
        value={form.name}
        onChangeText={value => set('name', value)}
        maxLength={40}
        autoCapitalize="words"
      />
      <ChoiceChips
        label="Color types"
        note="pick 1 or 2"
        options={TYPE_CHOICES}
        selected={form.colorType}
        onToggle={toggleType}
        max={2}
        error={errors.colorType}
      />

      {/* The hex code, with a swatch beside it that shows the color as it's typed. */}
      <View style={fieldStyles.field}>
        <Text aria-hidden style={fieldStyles.label}>
          Hex code
        </Text>
        <View style={styles.hexRow}>
          <Swatch hexcode={form.hexcode} size="medium" />
          <TextInput
            value={form.hexcode}
            onChangeText={value => set('hexcode', value)}
            aria-label="Hex code"
            placeholder="#ff4500"
            placeholderTextColor={PLACEHOLDER_COLOR}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            maxLength={7}
            {...describedBy(errors.hexcode ? hexNoteId : undefined, Boolean(errors.hexcode))}
            accessibilityHint={Platform.OS === 'web' ? undefined : errors.hexcode}
            style={[fieldStyles.input, styles.hexInput, Boolean(errors.hexcode) && fieldStyles.inputError]}
          />
        </View>
        {errors.hexcode ? (
          <Text nativeID={hexNoteId} style={[fieldStyles.note, fieldStyles.error]}>
            {errors.hexcode}
          </Text>
        ) : null}
      </View>

      <OpacityField
        value={form.opacity}
        onChange={value => set('opacity', value)}
        hexcode={form.hexcode}
        error={errors.opacity}
      />

      {/* The pallette it belongs to, from GET /pallettes?select=name&sort=name&limit=100. */}
      {pallettes.state.status === 'ready' && pallettes.state.data.length === 0 ? (
        <NoPallettes />
      ) : pallettes.state.status === 'ready' ? (
        <ChoiceChips
          label="Pallette"
          note="the one it belongs to"
          options={pallettes.state.data.map(pallette => ({ value: pallette.id, label: pallette.name }))}
          selected={form.pallette ? [form.pallette] : []}
          onToggle={value => set('pallette', value)}
          single
          error={errors.pallette}
        />
      ) : (
        <View style={fieldStyles.field}>
          <Text style={fieldStyles.label}>Pallette</Text>
          <Text style={[fieldStyles.note, pallettes.state.status === 'error' && fieldStyles.error]}>
            {pallettes.state.status === 'loading'
              ? 'Loading the pallettes…'
              : "Couldn't load the pallettes. Is the server running?"}
          </Text>
        </View>
      )}

      <Notice notice={notice ?? fixMessage(errors)} onClose={notice ? () => setNotice(null) : undefined} />
      <FormActions>
        <FormButton
          label={saving ? 'Saving…' : id ? 'Save changes' : 'Create color'}
          onPress={save}
          disabled={saving}
        />
        <FormButton label="Cancel" variant="secondary" onPress={() => leave()} disabled={saving} needsInternet={false} />
      </FormActions>
    </>
  );
}

/** There are no pallettes yet, and a color needs one. Like the CRUD app, this says where to make one. */
function NoPallettes() {
  const offline = useOffline();
  const link = useLinkProps<RootStackParamList>({ screen: 'PalletteForm', action: StackActions.push('PalletteForm') });
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>Pallette</Text>
      <Text style={fieldStyles.note}>
        A color has to belong to a pallette, so make a pallette first:{' '}
        <Text {...(offline ? { role: link.role } : link)} style={styles.link}>
          New pallette
        </Text>
        .
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    gap: 6,
  },
  previewText: {
    fontFamily: fonts.code,
    fontSize: 14,
    color: colors.ink,
  },
  hexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hexInput: {
    flex: 1,
    fontFamily: fonts.code,
  },
  link: {
    textDecorationLine: 'underline',
  },
});
