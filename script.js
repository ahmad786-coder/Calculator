document.addEventListener("DOMContentLoaded", function () {
    const cart = [];
    const cartElement = document.getElementById("cart");

    // Function to render the cart
    function renderCart() {
        if (cart.length === 0) {
            cartElement.innerHTML = "<p>Cart is empty</p>";
            return;
        }

        let cartHTML = "<ul>";
        cart.forEach((item, index) => {
            cartHTML += `
                <li>
                    ${item.name} - $${item.price} x ${item.quantity}
                    <button class="remove-from-cart" data-index="${index}">Remove</button>
                </li>
            `;
        });
        cartHTML += "</ul>";
        cartHTML += `<p>Total: $${cart.reduce((total, item) => total + item.price * item.quantity, 0)}</p>`;
        cartElement.innerHTML = cartHTML;

        // Add event listeners to remove buttons
        document.querySelectorAll(".remove-from-cart").forEach(button => {
            button.addEventListener("click", function () {
                const index = this.getAttribute("data-index");
                cart.splice(index, 1);
                renderCart();
            });
        });
    }

    // Add event listeners to "Add to Cart" buttons
    document.querySelectorAll(".add-to-cart").forEach(button => {
        button.addEventListener("click", function () {
            const id = this.getAttribute("data-id");
            const name = this.getAttribute("data-name");
            const price = parseFloat(this.getAttribute("data-price"));

            // Check if the item is already in the cart
            const existingItem = cart.find(item => item.id === id);
            if (existingItem) {
                existingItem.quantity++;
            } else {
                cart.push({ id, name, price, quantity: 1 });
            }

            renderCart();
        });
    });
});