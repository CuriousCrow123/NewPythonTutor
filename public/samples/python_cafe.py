"""
Python Cafe — A complete ordering system that demonstrates
every major construct from an intro Python course.
"""

from io import StringIO


# ============================================================
# SECTION 1 — Cafe Setup (variables, types, string formatting)
# ============================================================

cafe_name = "Python Cafe"
year_opened = 2020
rating = 4.7
is_open = True
location = (33.64, -117.60)                    # tuple (immutable)
accepted_payments = {"cash", "credit", "debit"} # set

# f-string formatting
print(f"Welcome to {cafe_name}!")
print(f"Established {year_opened} | Rating: {rating}/5")

# .format() formatting
print("Located at lat {}, lon {}".format(*location))

# tuple unpacking
lat, lon = location
print(f"That's {lat}°N, {abs(lon)}°W")

# ternary expression
status = "OPEN" if is_open else "CLOSED"
print(f"We are currently {status}")
print(f"We accept: {', '.join(sorted(accepted_payments))}")
print()


# ============================================================
# SECTION 2 — Menu Classes (class, inheritance, super, __str__,
#              default args, None, isinstance, issubclass)
# ============================================================

class MenuItem:
    category_count = 0                  # class attribute

    def __init__(self, name, price, allergens=None):
        self.name = name
        self.price = price
        self.allergens = allergens if allergens is not None else set()
        MenuItem.category_count += 1

    def __str__(self):
        return f"{self.name} (${self.price:.2f})"

    def is_free(self):
        return self.price == 0

    def has_allergen(self, allergen):
        if allergen in self.allergens:
            return True
        return False


class Beverage(MenuItem):
    def __init__(self, name, price, hot=True, allergens=None):
        super().__init__(name, price, allergens)
        self.hot = hot

    def __str__(self):
        temp = "hot" if self.hot else "iced"
        return f"{self.name} ({temp}, ${self.price:.2f})"


class FoodItem(MenuItem):
    def __init__(self, name, price, vegetarian=False, allergens=None):
        super().__init__(name, price, allergens)
        self.vegetarian = vegetarian

    def __str__(self):
        tag = " [V]" if self.vegetarian else ""
        return f"{self.name}{tag} (${self.price:.2f})"


# confirm inheritance
print(f"Is Beverage a MenuItem? {issubclass(Beverage, MenuItem)}")
print(f"Is FoodItem a MenuItem? {issubclass(FoodItem, MenuItem)}")
print()


# ============================================================
# SECTION 3 — Build the Menu (lists, enumerate, slicing,
#              for loop, polymorphism)
# ============================================================

menu = [
    Beverage("Espresso", 3.50, allergens={"dairy"}),
    Beverage("Latte", 4.75, allergens={"dairy"}),
    Beverage("Iced Mocha", 5.25, hot=False, allergens={"dairy"}),
    Beverage("Green Tea", 2.50),
    Beverage("Water", 0.00),
    FoodItem("Croissant", 3.00, allergens={"gluten", "dairy"}),
    FoodItem("Salad", 8.50, vegetarian=True),
    FoodItem("Sandwich", 7.00, allergens={"gluten"}),
    FoodItem("Fruit Cup", 4.00, vegetarian=True),
]

print("--- FULL MENU ---")
for i, item in enumerate(menu, start=1):
    # polymorphism: __str__ varies by subclass
    print(f"  {i}. {item}")

# slicing — today's specials are the first 3 items
specials = menu[:3]
print(f"\nToday's specials: {[str(s) for s in specials]}")

# reverse slicing
reversed_menu = menu[::-1]
print(f"Last item first: {reversed_menu[0]}")
print()


# ============================================================
# SECTION 4 — Allergen Check (set operations, user input)
# ============================================================

all_allergens = set()
for item in menu:
    all_allergens = all_allergens | item.allergens

print(f"Allergens in our menu: {', '.join(sorted(all_allergens)) if all_allergens else 'none'}")

user_allergies_input = input("Enter your allergies (comma-separated, or 'none'): ").strip()

if user_allergies_input.lower() == "none" or user_allergies_input == "":
    user_allergies = set()
else:
    user_allergies = {a.strip().lower() for a in user_allergies_input.split(",")}

if user_allergies:
    # set intersection — which of the user's allergies are in our menu
    relevant = user_allergies & all_allergens
    if relevant:
        print(f"We'll watch out for: {', '.join(relevant)}")

    # set difference — safe items
    safe_items = [item for item in menu if not (item.allergens & user_allergies)]
    unsafe_items = [item for item in menu if item.allergens & user_allergies]

    print(f"Safe for you ({len(safe_items)} items):")
    for item in safe_items:
        print(f"  ✓ {item}")
    if unsafe_items:
        print(f"Avoid ({len(unsafe_items)} items):")
        for item in unsafe_items:
            print(f"  ✗ {item}")
else:
    print("No allergies noted — everything on the menu is available!")

print()


# ============================================================
# SECTION 5 — Discount System (closures, decorators)
# ============================================================

def make_discount(percent):
    """Closure: returns a discount function locked to a percentage."""
    def apply(price):
        return round(price * (1 - percent / 100), 2)
    return apply

loyalty_discount = make_discount(10)   # 10% off for returning customers
happy_hour_discount = make_discount(25) # 25% off during happy hour


def log_action(func):
    """Decorator: logs when key operations are called."""
    def wrapper(*args, **kwargs):
        print(f"  [log] {func.__name__} called")
        result = func(*args, **kwargs)
        print(f"  [log] {func.__name__} → {result}")
        return result
    return wrapper


@log_action
def calculate_total(item_prices, *discount_fns, **kwargs):
    """
    Sums prices, applies any number of discount functions in order,
    and optionally adds a tip.

    Demonstrates: *args, **kwargs, for loop, if statement
    """
    subtotal = 0
    for price in item_prices:
        subtotal += price
    subtotal = round(subtotal, 2)

    for fn in discount_fns:
        subtotal = fn(subtotal)

    tip = kwargs.get("tip", 0)
    if tip > 0:
        subtotal += tip

    return round(subtotal, 2)


# ============================================================
# SECTION 6 — Ordering Loop (while, try/except/finally,
#              input, tuple unpacking, None, validation)
# ============================================================

def validate_choice(text, max_value):
    """Returns an int if valid, or None if not."""
    try:
        choice = int(text)
    except ValueError:
        return None
    if choice < 1 or choice > max_value:
        return None
    return choice


print("--- PLACE YOUR ORDER ---")
print("Enter item number to add, 'r' to remove last, or 'done' to finish.\n")

order_items = []  # list of (MenuItem, quantity) tuples

while True:
    # show running order
    if order_items:
        print("  Your order so far:")
        for item, qty in order_items:    # tuple unpacking
            print(f"    {qty}x {item}")
        print()

    user_input = input("Choice: ").strip().lower()

    if user_input == "done":
        break
    elif user_input == "r":
        if order_items:
            removed_item, removed_qty = order_items.pop()  # tuple unpacking
            print(f"  Removed {removed_qty}x {removed_item}")
        else:
            print("  Nothing to remove.")
        continue

    try:
        choice = validate_choice(user_input, len(menu))
        if choice is None:                                 # explicit None check
            print(f"  Please enter 1-{len(menu)}, 'r', or 'done'.")
            continue

        selected = menu[choice - 1]

        # warn about allergens
        if user_allergies and (selected.allergens & user_allergies):
            print(f"  ⚠ {selected.name} contains: {', '.join(selected.allergens & user_allergies)}")
            confirm = input("  Still add it? (y/n): ").strip().lower()
            if confirm != "y":
                print("  Skipped.")
                continue

        qty_input = input(f"  How many {selected.name}? ").strip()
        qty = int(qty_input)
        if qty < 1:
            print("  Quantity must be at least 1.")
            continue

        order_items.append((selected, qty))
        print(f"  Added {qty}x {selected}")

    except ValueError:
        print("  Invalid number, try again.")
    finally:
        print("  ─" * 15)

print()


# ============================================================
# SECTION 7 — Order Processing (generator, lambda, sorted, map,
#              filter, zip, any, all, isinstance, comprehensions)
# ============================================================

if len(order_items) == 0:
    print("You didn't order anything. Come back soon!")
else:
    # generator — yields line totals one at a time
    def line_totals(orders):
        for item, qty in orders:
            yield item.price * qty

    subtotal = sum(line_totals(order_items))

    # lambda + sorted — show items most expensive first
    sorted_order = sorted(order_items, key=lambda pair: pair[0].price, reverse=True)
    print("Your order (most expensive first):")
    for item, qty in sorted_order:
        print(f"  {qty}x {item} = ${item.price * qty:.2f}")

    # map — extract just the item names
    item_names = list(map(lambda pair: pair[0].name, order_items))
    print(f"\nItems: {', '.join(item_names)}")

    # filter — only beverages
    beverage_orders = list(filter(lambda pair: isinstance(pair[0], Beverage), order_items))
    food_orders = list(filter(lambda pair: isinstance(pair[0], FoodItem), order_items))
    print(f"Beverages: {len(beverage_orders)}, Food: {len(food_orders)}")

    # zip — pair names with per-unit prices
    names_col = [item.name for item, qty in order_items]
    prices_col = [item.price for item, qty in order_items]
    price_lookup = dict(zip(names_col, prices_col))
    print(f"Price lookup: {price_lookup}")

    # any / all
    has_free = any(item.is_free() for item, qty in order_items)
    all_under_10 = all(item.price < 10 for item, qty in order_items)
    print(f"Any free items? {has_free}")
    print(f"All under $10? {all_under_10}")

    # isinstance count
    bev_count = sum(1 for item, _ in order_items if isinstance(item, Beverage))
    food_count = sum(1 for item, _ in order_items if isinstance(item, FoodItem))
    print(f"Beverage items: {bev_count}, Food items: {food_count}")

    # --- apply discounts and tip ---
    print(f"\nSubtotal: ${subtotal:.2f}")

    use_discount = input("Do you have a loyalty card? (y/n): ").strip().lower()

    if use_discount == "y":
        print("Applying 10% loyalty discount...")
        all_prices = [item.price * qty for item, qty in order_items]
        final = calculate_total(all_prices, loyalty_discount)
    else:
        all_prices = [item.price * qty for item, qty in order_items]
        final = calculate_total(all_prices)

    tip_input = input("Add a tip? Enter amount or 0: ").strip()
    try:
        tip = float(tip_input)
    except ValueError:
        tip = 0

    if tip > 0:
        final = round(final + tip, 2)

    print(f"\n{'─' * 30}")
    print(f"  Final total: ${final:.2f}")
    if tip > 0:
        print(f"  (includes ${tip:.2f} tip)")
    print(f"{'─' * 30}")
    print()


    # ============================================================
    # SECTION 8 — Receipt & Report (dict comprehension, list
    #              comprehension, nested data, context manager,
    #              while countdown, reverse slice, StringIO)
    # ============================================================

    # dict comprehension — item count summary
    item_counts = {item.name: qty for item, qty in order_items}
    print(f"Item summary: {item_counts}")

    # list comprehension — formatted receipt lines
    receipt_lines = [
        f"  {qty}x {item.name:>15}  ${item.price * qty:.2f}"
        for item, qty in order_items
    ]

    # reverse slice — "your last pick was..."
    reversed_order = order_items[::-1]
    last_item, last_qty = reversed_order[0]
    print(f"Your last pick was: {last_qty}x {last_item.name}")

    # nested data structure — daily sales log
    daily_sales = {}
    from datetime import date
    today = date.today().strftime("%A")
    daily_sales[today] = [(item.name, qty) for item, qty in order_items]

    print(f"\nSales logged for {today}:")
    for day, sales in daily_sales.items():
        total_items = sum(q for _, q in sales)
        print(f"  {day}: {total_items} items sold")

    # context manager — write receipt to a buffer (simulated file)
    receipt_buffer = StringIO()
    with receipt_buffer:
        receipt_buffer.write(f"{'=' * 30}\n")
        receipt_buffer.write(f"  {cafe_name} Receipt\n")
        receipt_buffer.write(f"{'=' * 30}\n")
        for line in receipt_lines:
            receipt_buffer.write(line + "\n")
        receipt_buffer.write(f"{'─' * 30}\n")
        receipt_buffer.write(f"  Total: ${final:.2f}\n")
        if tip > 0:
            receipt_buffer.write(f"  Tip:   ${tip:.2f}\n")
        receipt_buffer.write(f"{'=' * 30}\n")
        receipt_buffer.write(f"  Thank you for visiting {cafe_name}!\n")

        receipt_text = receipt_buffer.getvalue()

    print("\n" + receipt_text)

    # while countdown
    prep_time = 3
    print("Your order will be ready in...")
    while prep_time > 0:
        print(f"  {prep_time}...")
        prep_time -= 1
    print("  ☕ Ready! Enjoy!")

    # total items ever created through MenuItem
    print(f"\n(Menu items created this session: {MenuItem.category_count})")
