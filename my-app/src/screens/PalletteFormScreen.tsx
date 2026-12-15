import { StackActions, useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';

import ChoiceChips from '@/components/forms/ChoiceChips';
import FormButton from '@/components/forms/FormButton';
import { FormActions, LoadFirst } from '@/components/forms/FormActions';
import FormPage from '@/components/forms/FormPage';
import HexCodeList from '@/components/forms/HexCodeList';
import TextField from '@/components/forms/TextField';
import Notice from '@/components/Notice';
import { API_URL } from '@/constants/api';
import { COLOR_TYPES, NEW_HEX } from '@/constants/colorTypes';
import { useApi } from '@/hooks/useApi';
import { fieldLines, useChanges, type Notice as NoticeData } from '@/hooks/useChanges';
import type { RootStackParamList } from '@/navigation/routes';
import { asObject, toText, type JsonObject } from '@/utils/format';
import { errorText, resultText, sendJson } from '@/utils/request';
import { checkPallette, fixMessage, isValid, serverFieldErrors, type FieldErrors, type PalletteForm } from '@/utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'PalletteForm'>;

/** A new pallette starts with no types and one orange-red hex code, like the CRUD app's. */
const EMPTY: PalletteForm = { name: '', Description: '', colorTypes: [], hexcodes: [NEW_HEX] };

/** The 10 color types as chips, plus any other types a pallette already has, like "teal". */
function typeChoices(picked: string[]) {
  const known = COLOR_TYPES.map(type => ({ value: type.value, label: type.value, dot: type.dot }));
  const extra = picked.filter(type => !known.some(choice => choice.value === type));
  return [...known, ...extra.map(type => ({ value: type, label: type }))];
}

/**
 * A pallette from the API as the form's values.
 * Its types are one string, like "Red, White", so they're split into ["red", "white"].
 */
function toForm(pallette: JsonObject): PalletteForm {
  const types = toText(pallette.colorTypes)
    .split(',')
    .map(type => type.trim().toLowerCase())
    .filter(Boolean);
  const hexcodes = Array.isArray(pallette.hexcodes) ? pallette.hexcodes.map(toText) : [];
  return {
    name: toText(pallette.name),
    Description: toText(pallette.Description),
    colorTypes: [...new Set(types)],
    hexcodes: hexcodes.length > 0 ? hexcodes : [NEW_HEX],
  };
}

/** Reads { data: { …the pallette } }. */
function readPallette(body: JsonObject | null): PalletteForm {
  return toForm(asObject(body?.data) ?? {});
}

/**
 * The pallette form, like the CRUD app's PalletteForm.
 * - From "+ New pallette": empty, and Create pallette sends POST /pallettes.
 * - From a card's Edit: filled in, and Save changes sends PUT /pallettes/<id>.
 */
export default function PalletteFormScreen({ route }: Props) {
  const id = route.params?.id;
  if (!id) {
    return (
      <FormPage title="New pallette" intro="Fill it in, then press Create pallette. That sends POST /pallettes.">
        <PalletteFields initial={EMPTY} />
      </FormPage>
    );
  }
  return (
    <FormPage
      title="Edit pallette"
      intro={`Change anything, then press Save changes. That sends PUT /pallettes/${id}.`}
    >
      <EditPallette id={id} />
    </FormPage>
  );
}

/** Loads the pallette (GET /pallettes/<id>), then shows the form filled in. */
function EditPallette({ id }: { id: string }) {
  const { state, retry } = useApi(`${API_URL}/pallettes/${encodeURIComponent(id)}`, readPallette);
  return (
    <LoadFirst state={state} retry={retry} loading="Loading the whole pallette…" failed="Could not load the pallette">
      {pallette => <PalletteFields id={id} initial={pallette} />}
    </LoadFirst>
  );
}

function PalletteFields({ id, initial }: { id?: string; initial: PalletteForm }) {
  const navigation = useNavigation();
  const { changed, showNotice } = useChanges();
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<NoticeData | null>(null);
  const [saving, setSaving] = useState(false);

  // Changing a field takes its red message away.
  const set = <K extends keyof PalletteForm>(field: K, value: PalletteForm[K]) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => {
      const { [field]: _gone, ...rest } = current;
      return rest;
    });
  };

  const toggleType = (type: string) =>
    set(
      'colorTypes',
      form.colorTypes.includes(type) ? form.colorTypes.filter(item => item !== type) : [...form.colorTypes, type],
    );

  // Back to the list underneath, which loads again. After a save, the list shows the message.
  // Opened from another screen (like the color form's "New pallette" link), it just goes back there,
  // since a message left for the Pallettes list would only turn up later, out of place.
  const leave = (message?: NoticeData) => {
    const state = navigation.getState();
    const below = state && state.index > 0 ? state.routes[state.index - 1] : undefined;
    if (message && (!below || below.name === 'Pallettes')) showNotice('Pallettes', message);
    if (below) navigation.goBack();
    else navigation.dispatch(StackActions.replace('Pallettes'));
  };

  const save = async () => {
    const found = checkPallette(form);
    setErrors(found);
    if (!isValid(found)) {
      setNotice(null);
      return;
    }

    setSaving(true);
    setNotice(null);
    // Every field is sent, like the CRUD app. The types go as one string, like "red, white".
    const body = {
      name: form.name.trim(),
      Description: form.Description.trim(),
      colorTypes: form.colorTypes.join(', '),
      hexcodes: form.hexcodes.map(code => code.trim()),
    };
    try {
      const result = await sendJson(id ? 'PUT' : 'POST', id ? `pallettes/${id}` : 'pallettes', body);
      if (result.ok) {
        changed();
        leave({ type: 'success', text: resultText(result) });
        return;
      }
      // The API's messages go under their fields. A name that's taken (409) goes under Name.
      const fields = serverFieldErrors(result.errors);
      if (result.status === 409) fields.name = result.message;
      setErrors(fields);
      setNotice({ type: 'error', text: resultText(result), fields: fieldLines(result.errors) });
    } catch (error) {
      setNotice({ type: 'error', text: errorText(error) });
    }
    setSaving(false);
  };

  return (
    <>
      <TextField
        label="Name"
        hint="2 to 30 characters. No two pallettes can have the same name."
        error={errors.name}
        value={form.name}
        onChangeText={value => set('name', value)}
        maxLength={60}
        autoCapitalize="words"
      />
      <TextField
        label="Description"
        hint="Up to 255 characters"
        error={errors.Description}
        value={form.Description}
        onChangeText={value => set('Description', value)}
        multiline
        maxLength={300}
      />
      <ChoiceChips
        label="Color types"
        note="pick as many as you like"
        options={typeChoices(form.colorTypes)}
        selected={form.colorTypes}
        onToggle={toggleType}
        error={errors.colorTypes}
      />
      <HexCodeList hexcodes={form.hexcodes} onChange={value => set('hexcodes', value)} error={errors.hexcodes} />

      <Notice notice={notice ?? fixMessage(errors)} onClose={notice ? () => setNotice(null) : undefined} />
      <FormActions>
        <FormButton
          label={saving ? 'Saving…' : id ? 'Save changes' : 'Create pallette'}
          onPress={save}
          disabled={saving}
        />
        <FormButton label="Cancel" variant="secondary" onPress={() => leave()} disabled={saving} needsInternet={false} />
      </FormActions>
    </>
  );
}
