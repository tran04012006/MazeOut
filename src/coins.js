import { useFreeze, useHint } from "./game.js";

export const LEVEL_REWARD = 10;
export const BOOSTER_PRICE = 20;
const saveKey = "mazeout.wallet";

function readCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function createWallet(storage) {
  let saved;
  try {
    storage ??= globalThis.localStorage;
    saved = JSON.parse(storage?.getItem(saveKey) ?? "null");
  } catch {
    // A damaged or unavailable save starts an empty wallet.
  }
  const wallet = {
    balance: readCount(saved?.balance),
    freezes: readCount(saved?.freezes),
    hints: readCount(saved?.hints),
  };
  const rewarded = new WeakSet();

  function save() {
    try {
      storage?.setItem(saveKey, JSON.stringify(wallet));
    } catch {
      // Keep the wallet available in memory when storage is blocked.
    }
  }

  function count(state, key) {
    return state[key] + wallet[key];
  }

  return {
    get balance() { return wallet.balance; },
    count,

    reward(state) {
      if (state.status !== "LevelCompleted" && state.status !== "GameCompleted")
        return false;
      if (rewarded.has(state)) return false;
      rewarded.add(state);
      wallet.balance += LEVEL_REWARD;
      save();
      return true;
    },

    useOrBuy(state, key) {
      if (state.status !== "Playing" || !state.arrows.length) return state;
      if (key !== "freezes" && key !== "hints") return state;
      const freeze = key === "freezes";
      if (freeze ? state.frozenFor > 0 : state.hintId !== null) return state;

      if (count(state, key) === 0) {
        if (wallet.balance < BOOSTER_PRICE) return state;
        wallet.balance -= BOOSTER_PRICE;
        wallet[key]++;
        save();
        return state;
      }

      const use = freeze ? useFreeze : useHint;
      if (state[key] > 0) return use(state);

      // Offer one paid charge to the game and spend it only on success.
      const charged = { ...state, [key]: 1 };
      const next = use(charged);
      if (next === charged) return state;
      wallet[key]--;
      save();
      return next;
    },
  };
}
