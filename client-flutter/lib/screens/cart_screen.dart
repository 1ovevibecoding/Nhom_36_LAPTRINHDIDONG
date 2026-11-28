import 'package:flutter/material.dart';

/// Tab "Gio hang". Gio hang that (them mon, tuy chon, topping, ma giam gia)
/// duoc noi o buoc tiep theo.
class CartScreen extends StatelessWidget {
  const CartScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Giỏ hàng'),
        automaticallyImplyLeading: false,
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.shopping_cart_outlined, size: 72, color: Colors.grey),
              const SizedBox(height: 12),
              Text(
                'Giỏ hàng đang trống',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              const Text(
                'Chọn món trong thực đơn để thêm vào giỏ.',
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
