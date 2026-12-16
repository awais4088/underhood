import { aiBusyRetry } from '@/lib/aiRetry';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth, useCurrentUser } from '@/features/auth/hooks';
import { useBuildLearningPath } from '@/features/paths/hooks';
import { queryKeys } from '@/lib/queryKeys';
import { profileApi } from './api';
import {
  BUILDING_STEP_IDS,
  chatReducer,
  hasProfileChanges,
  INITIAL_CHAT_STATE,
  isAboutLongEnough,
  isBuildingFinished,
  isChatInputError,
  isProfileComplete,
  mergeInterpretedProfile,
  profileFormValues,
} from './utils';

// A step of "Building your profile" appears every this many ms (all at once with reduced motion).
const BUILDING_STEP_MS = 850;
// The pause on the finished list before moving on to Home.
const BUILDING_DONE_PAUSE_MS = 900;

// Saves the learning profile and puts the returned user in the session, so the onboarding guard lets
// the learner in and later AI requests are made for the new profile. Paths of tracks not started yet are
// rebuilt for the new profile, so every track view refreshes. With `{ updateSession: false }` the caller
// puts the user in the session itself (onboarding does, once "Building your profile" is done).
export function useSaveProfile({ updateSession = true } = {}) {
  const { updateUser } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: profileApi.save,
    onSuccess: (user) => {
      if (updateSession) updateUser(user);
      return queryClient.invalidateQueries({ queryKey: queryKeys.languages.all });
    },
  });
}

// Asks the AI to read what the learner wrote (the chat so far).
export function useInterpretProfile() {
  return useMutation({ mutationFn: profileApi.interpret, ...aiBusyRetry });
}

// ---- client state ----

// The onboarding chat: its state (chatReducer) and `send()`, which sends the box's text and feeds the
// AI's answer (or failure) back into the state.
export function useOnboardingChat() {
  const [state, dispatch] = useReducer(chatReducer, INITIAL_CHAT_STATE);
  const interpret = useInterpretProfile();
  const { mutate } = interpret;

  const send = useCallback(
    (nextState) => {
      mutate(nextState.conversation, {
        onSuccess: (answer) => dispatch({ type: 'answered', answer }),
        onError: (error) => dispatch({ type: 'failed', error }),
      });
    },
    [mutate],
  );

  // Sends the box's text, if it can be sent: the reducer adds it to the conversation, then the AI reads it.
  const sendMessage = useCallback(() => {
    const nextState = chatReducer(state, { type: 'sent' });
    if (nextState === state) return;
    dispatch({ type: 'sent' });
    send(nextState);
  }, [state, send]);

  return { state, dispatch, sendMessage };
}

// "Building your profile": saves the profile, then builds the learning path of the first chosen track,
// while the steps appear one by one. When everything is shown and done, puts the saved user in the session
// (the onboarding page then moves on to Home). A failed path build doesn't stop it: the path is built
// when the track is first opened. Returns { revealed, isSaved, isPathSettled, saveError, retry }.
export function useBuildProfile(draft) {
  const { updateUser } = useAuth();
  const saveProfile = useSaveProfile({ updateSession: false });
  const buildPath = useBuildLearningPath(draft.tracks[0]);
  // With reduced motion every step shows at once; otherwise they appear one by one.
  const [revealed, setRevealed] = useState(() =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? BUILDING_STEP_IDS.length : 1,
  );
  const hasStartedRef = useRef(false);
  const { mutate: save } = saveProfile;
  const { mutate: build } = buildPath;

  const start = useCallback(
    () => save(draft, { onSuccess: () => (draft.tracks[0] ? build() : undefined) }),
    [save, build, draft],
  );

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    start();
  }, [start]);

  useEffect(() => {
    if (revealed >= BUILDING_STEP_IDS.length) return undefined;
    const timer = setTimeout(() => setRevealed((count) => count + 1), BUILDING_STEP_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  const isSaved = saveProfile.isSuccess;
  const isPathSettled = !draft.tracks[0] || buildPath.isSuccess || buildPath.isError;
  const isFinished = isBuildingFinished({ revealed, isSaved, isPathSettled });
  const savedUser = saveProfile.data;

  useEffect(() => {
    if (!isFinished) return undefined;
    const timer = setTimeout(() => updateUser(savedUser), BUILDING_DONE_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [isFinished, savedUser, updateUser]);

  return {
    revealed,
    isSaved,
    isPathSettled,
    path: buildPath.data,
    isPathFailed: buildPath.isError,
    saveError: saveProfile.error,
    retry: start,
  };
}

// The learning profile form of Settings. Saving with changed words asks the AI to read them again (it may
// ask one question first, `followUp`), then saves its level, goal, focus and summary (chips changed by
// hand win). When the AI can't read them, `isAiUnavailable` and the next save keeps the chips as chosen.
export function useProfileSettingsForm() {
  const user = useCurrentUser();
  const [values, setValues] = useState(() => profileFormValues(user.profile));
  const [touchedFields, setTouchedFields] = useState([]);
  const [followUp, setFollowUp] = useState(null); // { conversation, reply }
  const [isAiUnavailable, setAiUnavailable] = useState(false);
  const saveProfile = useSaveProfile();
  const interpret = useInterpretProfile();
  const savedAbout = (user.profile?.about ?? '').trim();
  const about = values.about.trim();
  const isDirty = hasProfileChanges(values, user.profile);
  const isAboutValid = !about || isAboutLongEnough(about);

  function reset(profile) {
    setValues(profileFormValues(profile));
    setTouchedFields([]);
    setFollowUp(null);
  }

  function save(nextValues) {
    saveProfile.mutate(nextValues, {
      onSuccess: (savedUser) => {
        reset(savedUser.profile);
        setAiUnavailable(false);
        toast.success('Learning profile saved');
      },
    });
  }

  function readWithAi(conversation) {
    interpret.mutate(conversation, {
      onSuccess: (answer) => {
        if (answer.status === 'needs_more')
          setFollowUp({
            conversation: [...conversation, { role: 'assistant', content: answer.question }],
            reply: '',
          });
        else save(mergeInterpretedProfile(values, answer.profile, touchedFields));
      },
      onError: (error) => {
        if (isChatInputError(error, conversation)) return;
        setFollowUp(null);
        setAiUnavailable(true);
      },
    });
  }

  return {
    values,
    followUp,
    isAiUnavailable,
    isDirty,
    isAboutValid,
    isBusy: interpret.isPending || saveProfile.isPending,
    canSave: isDirty && isAboutValid && isProfileComplete(values) && !followUp,
    error:
      saveProfile.error ?? (isChatInputError(interpret.error, [{ role: 'user' }]) ? interpret.error : null),
    setAbout: (text) => setValues((current) => ({ ...current, about: text })),
    setChip: (field, value) => {
      setValues((current) => ({ ...current, [field]: value }));
      setTouchedFields((fields) => [...new Set([...fields, field])]);
    },
    setReply: (reply) => setFollowUp((current) => ({ ...current, reply })),
    discard: () => reset(user.profile),
    submit: () => {
      if (about && about !== savedAbout && !isAiUnavailable) readWithAi([{ role: 'user', content: about }]);
      else save(about !== savedAbout ? { ...values, summary: '' } : values);
    },
    answerFollowUp: () => {
      const reply = followUp?.reply.trim();
      if (reply) readWithAi([...followUp.conversation, { role: 'user', content: reply }]);
    },
  };
}
