import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(body: Center(child: Text('المتجر يعمل كموقع: افتح رابط الموقع'))),
      ),
    ));
