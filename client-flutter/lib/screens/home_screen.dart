import 'package:flutter/material.dart';

import 'account_screen.dart';
import 'cart_screen.dart';
import 'menu_screen.dart';
import 'orders_screen.dart';

/// Khung 4 tab: Thuc don - Gio hang - Don cua toi - Tai khoan.
/// Dung `IndexedStack` de moi tab giu trang thai khi chuyen qua lai.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _chiSo = 0;

  static const List<Widget> _cacManHinh = [
    MenuScreen(),
    CartScreen(),
    OrdersScreen(),
    AccountScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _chiSo, children: _cacManHinh),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _chiSo,
        onDestinationSelected: (chiSo) => setState(() => _chiSo = chiSo),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Thực đơn',
          ),
          NavigationDestination(
            icon: Icon(Icons.shopping_cart_outlined),
            selectedIcon: Icon(Icons.shopping_cart),
            label: 'Giỏ hàng',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long),
            label: 'Đơn của tôi',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'Tài khoản',
          ),
        ],
      ),
    );
  }
}
