(function(root){
const cases={
  "normal": {
    "title": "Normal order: 8 bikes",
    "level": "Independent practice",
    "input": {
      "qty": 8
    },
    "story": "The cycling club requests 8 bikes; 8 are available.",
    "steps": [
      "Submit 8 as the customer, then confirm as sales.",
      "Check 8 in the warehouse, dispatch, then confirm receipt."
    ],
    "expected": "Stock/reserved: 12/12 after confirmation and checking; 4/4 after dispatch. Deliver 8.",
    "question": "Why does physical stock remain 12 after confirmation?"
  },
  "negative": {
    "title": "Validation: -1 bike",
    "level": "Independent practice",
    "input": {
      "qty": -1
    },
    "story": "The customer accidentally enters -1.",
    "steps": [
      "Submit -1 and read the field feedback.",
      "Change to any whole number from 1 to 8 and complete the order."
    ],
    "expected": "The invalid input is blocked. After correcting to q (1 to 8), deliver q; final on-hand stock is 12 minus q and reserved stock is 4. For 1 bicycle, final on-hand stock is 11.",
    "question": "Which rule rejects a negative quantity?"
  },
  "shortage": {
    "title": "Shortage: change 10 to 8",
    "level": "Independent practice",
    "input": {
      "qty": 10
    },
    "story": "The customer requests 10 bikes, but only 8 are available.",
    "steps": [
      "Submit 10, then try sales confirmation.",
      "Read the feedback, change the request to 8 and complete the order."
    ],
    "expected": "The false branch returns to the customer without a new reservation. After correction, final stock/reserved is 4/4.",
    "question": "Was inventory reserved when the shortage feedback appeared?"
  },
  "return": {
    "title": "Manual return: change to 5",
    "level": "Independent practice",
    "input": {
      "qty": 8
    },
    "story": "A confirmed order is reduced to 5 before dispatch.",
    "steps": [
      "Submit 8 and confirm as sales.",
      "Warehouse returns to sales with a reason; sales returns to the customer.",
      "Change to 5, reconfirm, check 5, dispatch and receive."
    ],
    "expected": "Reservation returns to 4, rises to 9 after confirmation, and ends at 4. Final stock 7; delivered 5.",
    "question": "Why must the old reservation be reversed?"
  },
  "single": {
    "title": "Minimum order: 1 bike",
    "level": "Independent practice",
    "input": {
      "qty": 1,
      "shipQty": 1
    },
    "story": "One member purchases a single bike.",
    "steps": [
      "Submit and confirm 1.",
      "Check 1, dispatch and receive."
    ],
    "expected": "After confirmation: 12/5. After dispatch: 11/4.",
    "question": "Which valid orders would a minimum of 2 reject?"
  },
  "decimal": {
    "title": "Invalid quantity: 2.5 bikes",
    "level": "Independent practice",
    "input": {
      "qty": 2.5
    },
    "story": "The customer enters 2.5 by mistake. Correct it to any whole number from 1 to 8.",
    "steps": ["Submit 2.5 and observe the integer-validation feedback.", "Correct to any whole number from 1 to 8, check that shipment quantity matches, and complete the order."],
    "expected": "Block the decimal without changing stock. After correction to q (1 to 8), deliver q; on-hand stock is 12 minus q and reserved stock remains 4.",
    "question": "Would a minimum value of 1 reject 2.5?"
  },
  "missing": {
    "title": "Missing customer name",
    "level": "Independent practice",
    "input": {
      "qty": 3,
      "shipQty": 3,
      "customer": ""
    },
    "story": "The product and quantity are entered but the customer name is blank.",
    "steps": [
      "Submit with an empty customer name.",
      "Enter a customer name and complete the 3-bike order."
    ],
    "expected": "Required validation blocks submission. After correction: deliver 3, final stock/reserved 9/4.",
    "question": "Where should the required-field rule be configured?"
  },
  "mismatch": {
    "title": "Quantity mismatch: 7 versus 8",
    "level": "Independent practice",
    "input": {
      "qty": 8,
      "shipQty": 7
    },
    "story": "The confirmed order is 8, but the warehouse prepares 7.",
    "steps": [
      "Submit and confirm 8.",
      "Submit warehouse quantity 7 and read feedback.",
      "Correct to 8, then dispatch and receive."
    ],
    "expected": "7 is a valid integer but fails the business condition. Remain at checking with stock/reserved 12/12; final result 4/4.",
    "question": "Was feedback caused by form validation or a business condition?"
  },
  "increase": {
    "title": "Extra purchase: change 5 to 8",
    "level": "Independent practice",
    "input": {
      "qty": 5,
      "shipQty": 5
    },
    "story": "A confirmed 5-bike order increases to 8 before dispatch.",
    "steps": [
      "Submit 5 and confirm.",
      "Warehouse returns to sales; sales returns to the customer with a reason.",
      "Change to 8, reconfirm, check 8 and complete."
    ],
    "expected": "Reserved: 9, then 4 after return, then 12 after reconfirmation; final stock/reserved 4/4.",
    "question": "What happens if the old reservation is not reversed?"
  }
};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function guide(id){const c=cases[id];if(!c)return '';return `<section class="card case-guide"><h2>Scenario · ${esc(c.title)}</h2><p class="muted">${esc(c.level)} · Initial stock 12; other orders reserved 4</p><p>${esc(c.story)}</p><ol>${c.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p><strong>Think:</strong>${esc(c.question)}</p><details><summary>Expected result with the reference configuration</summary><p>${esc(c.expected)}</p><p>Compare expected and actual results. Explain which rule or route caused any difference.</p></details></section>`;}
const api={cases,guide};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WorkflowCases=api;
})(typeof window==='undefined'?globalThis:window);

(function(){const api=typeof module!=="undefined"&&module.exports?module.exports:window.WorkflowCases;Object.assign(api.cases,{"zero": {"title": "Zero quantity", "input": {"qty": 0}, "story": "Submit 0, then correct to 1 and complete.", "expected": "Reject 0; after delivering 1: on hand 11, reserved 4.", "level": "Required", "steps": ["Submit 0, then correct to 1 and complete."], "question": "Explain the rule that determines this result."}, "boundary7": {"title": "Available-stock boundary: 7", "input": {"qty": 7}, "story": "Submit 7 and complete the order.", "expected": "Deliver 7; on hand 5, reserved 4.", "level": "Required", "steps": ["Submit 7 and complete the order."], "question": "Explain the rule that determines this result."}, "boundary9": {"title": "Available-stock boundary: 9", "input": {"qty": 9}, "story": "Submit 9; after shortage feedback correct to 8 and complete.", "expected": "Return before reservation; after correction: on hand 4, reserved 4.", "level": "Required", "steps": ["Submit 9; after shortage feedback correct to 8 and complete."], "question": "Explain the rule that determines this result."}});})();
