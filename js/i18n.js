/* ==========================================================================
   لمّة — عربي / إنجليزي
   الترجمة بتشتغل على النص الظاهر بعد كل رسم (مش على البيانات).
   أسماء المطاعم والأصناف والموظفين بتفضل زي ما المطعم كتبها.
   اللغة بتتحفظ، والاتجاه بيتقلب لوحده (RTL/LTR).
   ========================================================================== */
window.I18N = (function () {
  'use strict';
  var K = 'lamma.lang';
  var lang = 'ar';
  try { lang = localStorage.getItem(K) || 'ar'; } catch (e) {}

  var D = {
    /* التنقل والعناوين */
    'الرئيسية': 'Home', 'طلباتي': 'My orders', 'السلة': 'Cart', 'حسابي': 'Account',
    'بالميزانية': 'By budget', 'حجز طاولة': 'Book a table', 'احجز طاولة': 'Book a table', 'اطلب بميزانيتك': 'Order by budget',
    'قول المبلغ وعدد الأفراد': 'Set an amount and headcount', 'تاريخ ووقت وعدد أفراد': 'Date, time, people',
    'الطلب بالميزانية': 'Order by budget', 'تتبع الطلب': 'Track order', 'السلة والطلب': 'Cart & checkout',
    'مطاعم قريبة منك': 'Restaurants near you', 'التوصيل إلى': 'Deliver to',
    'دوّر على مطعم أو أكلة': 'Search a restaurant or a dish', 'مفتوح': 'Open', 'مغلق': 'Closed',
    'التوصيل': 'Delivery', 'استلام': 'Pickup', 'دليفري': 'Delivery', 'على الترابيزة': 'Dine-in',
    'نوع الطلب': 'Order type', 'بيانات الطلب': 'Your details', 'الدفع': 'Payment',
    'بقشيش للمندوب': 'Tip the rider', 'بدون': 'None', 'كود خصم': 'Promo code', 'تطبيق': 'Apply',
    'الإجمالي الفرعي': 'Subtotal', 'الإجمالي': 'Total', 'بقشيش': 'Tip', 'خصم': 'Discount',
    'تأكيد الطلب': 'Place order', 'الاسم': 'Name', 'الموبايل': 'Mobile', 'العنوان': 'Address',
    'الشارع والعلامة': 'Street and landmark', 'رقم الترابيزة': 'Table number', 'اختار الترابيزة': 'Choose a table',
    'كاش عند الاستلام': 'Cash on delivery', 'إنستاباي': 'InstaPay', 'فودافون كاش': 'Vodafone Cash', 'فودافون': 'Vodafone', 'فيزا': 'Card',
    'كاش': 'Cash', 'حوّل على': 'Transfer to', 'ارفع إثبات التحويل': 'Upload transfer proof',
    'مفيش ملف': 'No file', 'السلة فاضية': 'Your cart is empty', 'اختار مطعم وابدأ تضيف أصناف.': 'Pick a restaurant and start adding items.',
    'اتفرج على المطاعم': 'Browse restaurants', 'أضف للسلة': 'Add to cart', 'الحجم': 'Size', 'إضافات': 'Extras',
    'ملاحظات على الصنف': 'Item notes', 'مثلاً: من غير بصل': 'e.g. no onions', 'وسط': 'Regular', 'كبير': 'Large',
    'جبنة إضافية': 'Extra cheese', 'بطاطس مقلية': 'Fries', 'عيش زيادة': 'Extra bread',
    'دوّر في منيو': 'Search the menu of', 'الكل': 'All', 'خلص': 'Sold out', 'متاح': 'Available',
    'حالة الطلب': 'Order status', 'وصل للمطعم': 'Sent to restaurant', 'قيد التحضير': 'Preparing',
    'جاهز': 'Ready', 'تم التسليم': 'Delivered', 'ملغي': 'Cancelled',
    'الطلب وصل المطعم': 'Order sent to the restaurant', 'المطعم بدأ التحضير': 'Restaurant started preparing',
    'جاهز وفي انتظار المندوب': 'Ready, waiting for a rider', 'جاهز للاستلام': 'Ready for pickup',
    'مستني': 'Waiting', 'تفاصيل الطلب': 'Order details', 'عنوان التوصيل': 'Delivery address',
    'كلم المطعم': 'Call restaurant', 'اطلب تاني': 'Order again', 'مدفوع': 'Paid', 'لسه متدفعش': 'Unpaid',
    'تقسيم الفاتورة': 'Split the bill', 'نصيب الفرد': 'Per person', 'لو الطلب مشترك، اعرف نصيب كل واحد': 'See each share',
    'قيّم الطلب': 'Rate your order', 'اكتب رأيك (اختياري)': 'Your review (optional)', 'ابعت التقييم': 'Send rating',
    'شكوى': 'Complaint', 'تقييمك': 'Your rating', 'نقاط لمّة': 'Lamma points',
    'كل 10 جنيه = نقطة · كل 10 نقاط = 1 جنيه خصم': 'Every 10 EGP = 1 point · 10 points = 1 EGP off',
    'اعزم صاحبك (+10 نقطة لك وله)': 'Invite a friend (+10 points each)', 'صاحب طلبوا من لينكك': 'friends ordered from your link',
    'عناويني': 'My addresses', 'بياناتي': 'My details', 'أضف': 'Add', 'مسح': 'Delete', 'حفظ': 'Save',
    'إعدادات': 'Settings', 'الوضع الليلي': 'Dark mode', 'بيتبع تليفونك، وتقدر تغيّره من هنا': 'Follows your phone, change it here',
    'الإشعارات': 'Notifications', 'تنبيه لما الطلب يتغيّر': 'Alert when the order changes', 'البيانات': 'Data',
    'محفوظة على الجهاز': 'Stored on this device', 'خروج': 'Sign out', 'طلب': 'orders', 'أصناف': 'items',
    'حجز طاولة جديد': 'New table booking', 'المطعم': 'Restaurant', 'اليوم': 'Day', 'الوقت': 'Time',
    'عدد الأفراد': 'People', 'النهاردة': 'Today', 'بكرة': 'Tomorrow', 'أكد الحجز': 'Confirm booking',
    'حجوزاتي': 'My bookings', 'مؤكد': 'Confirmed', 'مستني تأكيد': 'Awaiting confirmation',
    'تأمين الحجز': 'Booking deposit', 'المطعم مزدحم دلوقتي': 'The restaurant is busy right now',
    'سجّل في الانتظار': 'Join the waiting list', 'اقتراحات داخل الميزانية': 'Suggestions within budget',
    'اطلب الاقتراح ده من': 'Order this from', 'ميزانيتك': 'Your budget', 'السلة والدفع': 'Cart & payment',
    'هتكسب مع الطلب': 'You will earn', 'عندك': 'You have', 'نقطة': 'points', 'استخدم النقاط': 'Use points',

    /* سطح المطعم */
    'إدارة المطعم': 'Restaurant admin', 'الطلبات الحية': 'Live orders', 'المنيو': 'Menu',
    'الطاولات و QR': 'Tables & QR', 'الفواتير': 'Invoices', 'المخزون': 'Inventory', 'الموظفين': 'Staff',
    'العروض': 'Offers', 'التقييمات': 'Reviews', 'الإعدادات': 'Settings',
    'لوحة الطلبات الحية': 'Live orders board', 'بتتحدث لوحدها': 'Updates itself',
    'طلبات اليوم': 'Orders today', 'متوسط التحضير': 'Avg. prep', 'طلبات متأخرة': 'Late orders',
    'إيراد اليوم': 'Revenue today', 'متوسط الفاتورة': 'Avg. ticket', 'جديد': 'New',
    'تم': 'Done', 'توصيل': 'Delivery', 'طاولة': 'Table', 'طباعة': 'Print', 'قبول الطلب': 'Accept',
    'جاهز للتسليم': 'Mark ready', 'ابعت لمندوب': 'Assign rider', 'إيصال': 'Receipt', 'متأخر': 'Late',
    'مفتوح الآن': 'Open now', 'استقبال الطلبات': 'Accepting orders', 'متزامن': 'Synced',
    'صنف جديد': 'New item', 'تعديل': 'Edit', 'الصنف': 'Item', 'السعر': 'Price', 'الجرامات': 'Grams',
    'كالوري': 'Calories', 'الحالة': 'Status', 'القسم': 'Section', 'الوصف': 'Description', 'الصورة': 'Photo',
    'لحمة (جم)': 'Meat (g)', 'فراخ (جم)': 'Chicken (g)', 'رز (جم)': 'Rice (g)', 'متاح؟': 'Available?',
    'حفظ': 'Save', 'إلغاء': 'Cancel', 'امسح الصنف': 'Delete item', 'تعديل صنف': 'Edit item',
    'طاولة جديدة': 'New table', 'اطبع كل QR': 'Print all QR', 'فاضية': 'Free', 'مشغولة': 'Busy', 'محجوزة': 'Reserved',
    'لينك الطاولات (السيرفر المحلي)': 'Tables link (local server)', 'حفظ اللينك': 'Save link',
    'قايمة الانتظار': 'Waiting list', 'مستني': 'Waiting', 'نادي': 'Call', 'شيل': 'Remove',
    'إجمالي اليوم': 'Today total', 'تحصيل': 'Collect', 'تصدير CSV': 'Export CSV',
    'قيمة المخزون': 'Stock value', 'هالك الشهر': 'Waste this month', 'تحت الحد': 'Low stock',
    'تسجيل هالك': 'Record waste', 'الكمية': 'Quantity', 'سعر الشراء': 'Purchase price', 'الوحدة': 'Unit',
    'حد التنبيه': 'Low-stock alert', 'موظف': 'Staff member', 'الدور': 'Role', 'الكود': 'Code', 'الفرع': 'Branch',
    'عرض': 'Offer', 'عرض جديد': 'New offer', 'العنوان': 'Title', 'النوع': 'Type', 'القيمة': 'Value',
    'المطعم مفتوح': 'Restaurant open', 'مشغول / انتظار': 'Busy / waiting', 'مواعيد العمل': 'Opening hours',
    'يفتح': 'Opens', 'يقفل': 'Closes', 'الطباعة': 'Printing', 'طباعة تلقائية مع كل طلب': 'Auto-print each order',
    'عرض الورق': 'Paper width', 'المنصة': 'Platform', 'عمولة المنصة': 'Platform commission',
    'رسايل واتساب للعميل': 'WhatsApp messages to customer', 'رجّع البيانات التجريبية': 'Reset demo data',
    'التقييمات والشكاوى': 'Reviews & complaints', 'متوسط التقييم': 'Average rating', 'شكاوى مفتوحة': 'Open complaints',
    'تقييمات 5 نجوم': '5-star ratings', 'رد': 'Reply', 'اكتب رد': 'Write a reply', 'اتقفلت': 'Closed', 'مفتوحة': 'Open',

    /* المناديب */
    'المناديب': 'Riders', 'المتاح': 'Available', 'توصيلاتي': 'My deliveries', 'طلب متاح': 'Available orders',
    'طلبات متاحة للتوصيل': 'Orders available for delivery', 'استلم الطلب': 'Take order',
    'استلمت من المطعم': 'Picked up', 'في الطريق': 'On the way', 'اتصل': 'Call',
    'أرباح النهاردة': 'Today earnings', 'توصيلة النهاردة': 'Deliveries today', 'توصيلات الأسبوع': 'This week',
    'مستحق للمنصة': 'Owed to platform', 'الحساب الأسبوعي': 'Weekly account', 'سعر التوصيلة': 'Per delivery',
    'المستحق': 'Amount due', 'شغال': 'Active', 'موقوف': 'Suspended', 'حسابك موقوف': 'Your account is suspended',

    /* عام */
    'البيانات على الجهاز': 'Data on this device', 'متصل بسوبابيز': 'Connected to Supabase',
    'ج': 'EGP', 'د': 'min', 'جم': 'g',
    'مدير فرع': 'Branch manager', 'مدير صالة': 'Hall manager', 'كاشير': 'Cashier',
    'شيف': 'Chef', 'وايتر': 'Waiter', 'مدير': 'Manager', 'المدير': 'Manager', 'مندوب': 'Rider',
    'المتابعة': 'Oversight', 'متابعة': 'Oversight',
    'المدير هو اللي بيدخل على كل حاجة: الطلبات والمنيو والفلوس والمخزون والموظفين، وبيحدد كل موظف يشوف إيه.':
      'The manager has access to everything — orders, menu, money, inventory and staff — and decides what each employee can see.',
    'بيانات المدير': 'Manager details', 'تمسح الموظف ده؟': 'Delete this staff member?',
    'كل دور بيشوف إيه': 'What each role can see', 'بتتحدث لوحدها': 'Updates itself', 'آخر تحديث': 'Last update', 'متزامن': 'Synced',
    'فرع الحواشية': 'Hawashya branch', 'المطعم مفتوح': 'Restaurant open',
    'لسه مفيش طلبات': 'No orders yet', 'مفيش طلبات هنا': 'No orders here',
    'اكتب الاسم': 'Enter a name', 'اكتب العنوان': 'Enter the address', 'اكتب رقم الترابيزة': 'Enter a table number',
    'الحساب': 'Account', 'الوضع': 'Mode', 'طلبات': 'orders', 'دقيقة': 'min', 'صنف': 'item',
    'مطاعم في سوهاج': 'restaurants in Sohag', 'شوف الكل': 'See all', 'التقييم': 'Rating',
    'قريب منك': 'Near you', 'الطلبات المتاحة': 'Available orders', 'طلبات متاحة': 'Available orders',
    'المندوب': 'Rider', 'الفاتورة': 'Invoice', 'الطاولة': 'Table', 'الانتظار': 'Waiting',
    'الطلب': 'Order', 'إجمالي': 'Total', 'طريقة الدفع': 'Payment method', 'ملاحظات': 'Notes',
    'دخول إدارة المطعم': 'Restaurant admin sign-in', 'دخول مندوب': 'Rider sign-in', 'دخول العميل': 'Customer sign-in',
    'اختار حسابك': 'Choose your account', 'برنامج المطاعم والكافيهات — سوهاج': 'Restaurants & cafes program — Sohag',
    'المطاعم والمنيو والطلب وتتبع الطلب والحجز': 'Restaurants, menu, ordering, tracking and booking',
    'الطلبات الحية والمنيو والطاولات والفواتير والمخزون': 'Live orders, menu, tables, invoices, inventory',
    'الطلبات المتاحة والتوصيل والحساب الأسبوعي': 'Available orders, delivery and weekly account',
    'كل الصفحات في برنامج واحد. البيانات بتتسجل على الجهاز، ولو سوبابيز متظبط بتتزامن معاه.': 'All surfaces in one program. Data is stored on this device; with Supabase configured it syncs.',
    'شغال دلوقتي': 'Active now', 'محتاجة رد': 'Needs a reply', 'منيو المطعم': 'Restaurant menu',
    'صنف مخزون': 'Stock item', 'تعديل صنف مخزون': 'Edit stock item', 'عادي': 'Standard',
    'حط رقم إنستاباي': 'Add an InstaPay handle', 'حط رقم فودافون': 'Add a Vodafone number',
    'لو مقفول، العميل مش هيقدر يطلب': 'When closed, customers cannot order',
    'وقف الاستقبال من غير ما تقفل المطعم': 'Pause orders without closing the restaurant',
    'يمنع الحجز والجلوس بس': 'Blocks bookings and seating only',
    'محتاج الطابعة متوصلة بالجهاز': 'Needs the printer connected to this device',
    'بتتفعّل من إدارة المنصة لما تتحاج': 'Enabled from platform admin when needed',
    'مفيش فواتير مستنية': 'No unpaid invoices', 'كله متزامن': 'All synced', 'بيتزامن': 'Syncing',
    'دلوقتي': 'Now', 'الافتراضي': 'Default', 'الأعلى تقييماً': 'Top rated', 'الأسرع توصيل': 'Fastest delivery',
    'الأرخص توصيل': 'Cheapest delivery', 'توصيل مجاني': 'Free delivery', 'تقييم 4.5+': 'Rating 4.5+',
    'كل المطاعم': 'All restaurants', 'مطعمين': '2 restaurants', 'صنفين': '2 items',
    'كجم': 'kg', 'جم': 'g', 'لحمة': 'Meat', 'فراخ': 'Chicken', 'رز': 'Rice', 'كالوري': 'kcal',
    'عميل': 'Customer', 'عميل لمّة': 'Lamma customer', 'مدير المطعم': 'Restaurant manager',
    'سوهاج': 'Sohag', 'نعم': 'Yes', 'رجعت': 'Restored', 'رجّع': 'Restore', 'امسح': 'Delete',
    'فضّي': 'Clear', 'تمسح': 'Delete', 'ابدأ من هنا': 'Start here', 'شكرًا على تقييمك': 'Thanks for rating',
    'الشكوى وصلت للمطعم': 'Complaint sent to the restaurant', 'اتحصلت': 'Collected',
    'اتسجل الرد': 'Reply saved', 'اتسجل الهالك': 'Waste recorded', 'اتضاف العنوان': 'Address added',
    'اتطبق الخصم': 'Discount applied', 'اتمسح': 'Deleted', 'اتمسحت': 'Cleared', 'اتنادى': 'Called',
    'الكود مش شغال': 'Code is not valid', 'الكود مش شغال أو منتهي': 'Code is invalid or expired',
    'الإشعارات شغالة': 'Notifications are on', 'الإشعارات اتفعّلت': 'Notifications enabled',
    'الإشعارات مرفوضة من المتصفح': 'Notifications blocked by the browser',
    'المتصفح مش بيدعم الإشعارات': 'This browser does not support notifications',
    'المتصفح منع نافذة الطباعة': 'The browser blocked the print window',
    'المطعم مقفول دلوقتي': 'The restaurant is closed right now',
    'المطعم مش بيستقبل طلبات دلوقتي': 'The restaurant is not accepting orders right now',
    'اكتب اسم الصنف': 'Enter the item name', 'اكتب الرد الأول': 'Write the reply first',
    'اكتب الكمية': 'Enter the quantity', 'اكتب عنوان العرض': 'Enter the offer title',
    'الاسم والسعر مطلوبين': 'Name and price are required', 'اختيار رقم الترابيزة': 'Choose a table number',
    'اختار رقم الترابيزة': 'Choose a table number', 'استقبال الطلبات اشتغل': 'Orders are being accepted',
    'استقبال الطلبات وقف': 'Orders are paused', 'تمسح العرض ده؟': 'Delete this offer?',
    'الحجز اتبعت للمطعم': 'Booking sent to the restaurant', 'انت سجلت في الانتظار · هناديك': 'You are on the waiting list',
    'اتحسبت دعوة · +10 نقطة لمّة': 'Invite counted · +10 Lamma points',
    'شكوى من العميل': 'Complaint from the customer', 'مش هتقدر تستقبل طلبات وانت موقوف': 'You cannot take orders while suspended',
    'مستني المطعم يجهز': 'Waiting for the restaurant', 'يلا وصلها': 'Go deliver it',
    'هترجع كل البيانات التجريبية وتتمسح أي تعديلات؟': 'Reset to demo data and lose your changes?',
    'هتمسح كل البيانات اللي على الجهاز وترجع للبيانات التجريبية؟': 'Erase all data on this device and restore demo data?',
    'السلة فيها طلبات من مطعم تاني. نفضّيها ونبدأ من': 'Your cart has items from another restaurant. Clear it and start with',
    'نفضّي السلة؟': 'Clear the cart?', 'ارفع إثبات التحويل': 'Upload transfer proof',
    'اترفق إثبات التحويل': 'Transfer proof attached', 'دخول': 'Sign in',
    'مفيش رقم': 'No number', 'حجز': 'booking', 'كارت الختم': 'Stamp card',
    'ختم مع كل مشروب · 10 ختوم = مشروب مجاني': 'One stamp per drink · 10 stamps = a free drink',
    'العنوان الافتراضي': 'Default address', 'امسح': 'Clear', 'احجز طاولة': 'Book a table',
    'للفرد': 'per person', 'شوف الكل': 'See all', 'بعد 30 دقيقة': 'In 30 min', 'بعد ساعة': 'In 1 hour',
    'بعد ساعتين': 'In 2 hours', 'وقت الطلب': 'Order time', 'طلب مجدول': 'Scheduled order',
    'المطعم يبدأ التجهيز الساعة': 'Kitchen starts at', 'مشروب مجاني': 'free drink',
    'الترابيزة': 'Table', 'اختيار الترابيزة': 'Choose a table', 'الطلب وصل': 'Order received',
    'ج': 'EGP', 'د': 'min', 'جم': 'g',
    'مدير فرع': 'Branch manager', 'مدير صالة': 'Hall manager', 'كاشير': 'Cashier',
    'شيف': 'Chef', 'وايتر': 'Waiter', 'مدير': 'Manager', 'المدير': 'Manager', 'مندوب': 'Rider',
    'المتابعة': 'Oversight', 'متابعة': 'Oversight',
    'المدير هو اللي بيدخل على كل حاجة: الطلبات والمنيو والفلوس والمخزون والموظفين، وبيحدد كل موظف يشوف إيه.':
      'The manager has access to everything — orders, menu, money, inventory and staff — and decides what each employee can see.',
    'بيانات المدير': 'Manager details', 'تمسح الموظف ده؟': 'Delete this staff member?',
    'كل دور بيشوف إيه': 'What each role can see', 'بتتحدث لوحدها': 'Updates itself', 'آخر تحديث': 'Last update', 'متزامن': 'Synced',
    'المدير والصلاحيات والموظفين ومتابعة كل حاجة': 'The manager, permissions, staff and oversight of everything',
    'المدير': 'Manager', 'الصلاحيات': 'Permissions', 'كل دور بيشوف إيه': 'What each role can see',
    'متابعة كل حاجة': 'Oversight', 'آخر الطلبات': 'Latest orders', 'الموظفين': 'Staff',
    'لو الاقتراح اتقسم على أكتر من مطعم، كل مطعم بيبقى فاتورة لوحده وكل واحد ليه مندوب.':
      'If a suggestion spans more than one restaurant, each becomes its own bill with its own rider.',
    'دخول': 'Sign in', 'العميل': 'Customer', 'مندوب': 'Rider', 'رجوع': 'Back', 'قفل': 'Close',
    'اتحفظ': 'Saved', 'تمام': 'OK', 'لسه مفيش': 'Nothing yet', 'مفيش': 'No', 'مطعم': 'Restaurant',
    'مطاعم': 'restaurants', 'طلب جديد': 'New order', 'الطلبات': 'Orders'
  };

  function get() { return lang; }
  function set(l) {
    lang = l === 'en' ? 'en' : 'ar';
    try { localStorage.setItem(K, lang); } catch (e) {}
    apply();
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  function toggle() { set(lang === 'ar' ? 'en' : 'ar'); }
  function t(s) { return lang === 'en' ? (D[String(s).trim()] || s) : s; }
  function money(v) {
    var n = U.n(v);
    return lang === 'en' ? n + ' EGP' : n + ' ج.م';
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1 };

  // جمل مركّبة بتتبني من أرقام: بنترجمها بالنمط
  var RULES = [
    [/^من (\d+) د$/, '$1 min ago'],
    [/^من (\d+) س$/, '$1 h ago'],
    [/^من (\d+) يوم$/, '$1 d ago'],
    [/^دلوقتي$/, 'now'],
    [/^توصيل (\d[\d,]*)/, 'Delivery $1'],
    [/^1 (مطعم|مطعمين)$/, '1 restaurant'],
    [/^(\d[\d,]*) (مطعم|مطعمين|مطاعم)$/, '$1 restaurants'],
    [/^1 (طلب|طلبات)$/, '1 order'],
    [/^(\d[\d,]*) (طلب|طلبات)$/, '$1 orders'],
    [/^1 (فاتورة|فواتير)$/, '1 invoice'],
    [/^(\d[\d,]*) (فاتورة|فواتير)$/, '$1 invoices'],
    [/^1 (صنف|أصناف)$/, '1 item'],
    [/^(\d[\d,]*) (صنف|أصناف)$/, '$1 items'],
    [/^1 (توصيلة|توصيلات)$/, '1 delivery'],
    [/^(\d[\d,]*) (توصيلة|توصيلات)$/, '$1 deliveries'],
    [/^طاولة (\d+)$/, 'Table $1'],
    [/^ترابيزة (\d+)$/, 'Table $1'],
    [/^مجدول (\d+:\d+)$/, 'Scheduled $1'],
    [/^منتظر (\d+)$/, 'Waiting $1'],
    [/^(\d[\d,]*) (ج\.م|ج)$/, '$1 EGP'],
    [/^(\d[\d,]*) (د|دقيقة)$/, '$1 min'],
    [/^دوّر في منيو (.+)$/, 'Search the menu of $1'],
    [/^حوّل على (.+)$/, 'Transfer to $1'],
    [/^اطلب الاقتراح ده من (.+)$/, 'Order this from $1'],
    [/^عنك (\d+) نقطة/, 'You have $1 points'],
    [/^النهاردة (\d+)$/, 'Today $1'],
    [/^بكرة (\d+)$/, 'Tomorrow $1'],
    [/^(\d+) فاضية$/, '$1 free'],
    [/^(\d+) مشغولة أو محجوزة$/, '$1 busy or reserved'],
    [/^(\d+) شغال دلوقتي$/, '$1 active now'],
    [/^(\d+) تحت الحد$/, '$1 below par'],
    [/^(\d+) لسه متدفعتش$/, '$1 unpaid'],
    [/^باقي (\d+) يوم$/, '$1 days left'],
    [/^باقي (\d+) أيام$/, '$1 days left'],
    [/^(\d+) ص$/, '$1 AM'],
    [/^(\d+) م$/, '$1 PM'],
    [/^دلوقتي (.+)$/, 'now $1'],
    [/^(.+) إيراد النهاردة$/, "$1 today"],
    [/^(.+) آخر ٧ أيام$/, '$1 last 7 days'],
    [/^(\d+) قرب ينتهي$/, '$1 expiring soon'],
    [/^(\d+) صنف تحت الحد$/, '$1 items below par'],
    [/^(.+)\s*\(الحد (\d+)\)$/, '$1 (par $2)'],
    [/^ترابيزة (\d+)$/, 'Table $1'],
    [/^باقي (\d+) أيام$/, '$1 days left'],
    [/^1 لسه متدفعش$/, '1 unpaid'],
    [/^(\d+) عرض شغال$/, '$1 active offers'],
    [/^1 عرض شغال$/, '1 active offer'],
    [/^(\d+) أقسام$/, '$1 sections'],
    [/^كود ([^·]+)$/, 'Code $1'],
    [/^من ([^·]+) إلى ([^·]+)$/, 'From $1 to $2'],
    [/^أول (\d+) صفوف$/, 'Top $1 rows'],
    [/^اتستخدم (\d+) مرة$/, 'Used $1 times'],
    [/^من (\d+)$/, 'out of $1'],
    [/^آخر (\d+) أيام$/, 'Last $1 days'],
    [/^(\d+) (أفراد|فرد)$/, '$1 people'],
    [/^(\d+) ترابيزة$/, '$1 tables'],
    [/^(\d+) موظف$/, '$1 staff'],
    [/^(\d+) تقييم$/, '$1 reviews'],
    [/^(\d+) شكوى مفتوحة$/, '$1 open complaints'],
    [/^(\d+) نقطة$/, '$1 points'],
    [/^(\d+) مم$/, '$1 mm'],
    [/^(\d+(\.\d+)?) كجم$/, '$1 kg'],
    [/^(\d+(\.\d+)?) لتر$/, '$1 L'],
    [/^(\d+) علبة$/, '$1 cans'],
    [/^(\d+) جم$/, '$1 g'],
    [/^رز (\d+) جم$/, 'Rice $1 g'],
    [/^لحمة (\d+) جم$/, 'Beef $1 g'],
    [/^فراخ (\d+) جم$/, 'Chicken $1 g'],
    [/^نشويات (\d+) جم$/, 'Carbs $1 g'],
    [/^كبير \+(.+)$/, 'Large +$1'],
    [/^وسط \+(.+)$/, 'Regular +$1'],
    [/^(\d+) مل$/, '$1 ml'],
    [/^1 موظف$/, '1 staff member'],
    [/^1 تقييم$/, '1 review'],
    [/^1 شكوى مفتوحة$/, '1 open complaint'],
    [/^1 نقطة$/, '1 point'],
    [/^1 قسم$/, '1 section'],
    [/^(\d{1,2}:\d{2})\s*ص\s*-\s*(\d{1,2}:\d{2})\s*ص$/, '$1 AM - $2 AM'],
    [/^(\d{1,2}:\d{2})\s*م\s*-\s*(\d{1,2}:\d{2})\s*م$/, '$1 PM - $2 PM'],
    [/^(\d{1,2}:\d{2})\s*ص\s*-\s*(\d{1,2}:\d{2})\s*م$/, '$1 AM - $2 PM'],
    [/^(\d{1,2}:\d{2})\s*م\s*-\s*(\d{1,2}:\d{2})\s*ص$/, '$1 PM - $2 AM'],
    [/^1 نقطة$/, '1 point'],
    [/^(\d+) نقطة$/, '$1 points'],
    [/^1 (نقطة|نقاط) لمّة$/, '1 Lamma point'],
    [/^(\d+) (نقطة|نقاط) لمّة$/, '$1 Lamma points'],
    [/^(\d+) من 10$/, '$1 of 10'],
    [/^اطلب تاني$/, 'Order again'],
    [/^كلم المطعم$/, 'Call restaurant'],
    [/^(\d+) ج\.م$/, '$1 EGP'],
    [/^(\d+)-(\d+) د$/, '$1-$2 min'],
    [/^(\d[\d,]*) كالوري$/, '$1 kcal'],
    [/^(\d[\d,]*) جم$/, '$1 g'],
    [/^(.*) · خلص$/, '$1 · Sold out'],
    [/^(\d[\d,]*) EGP للفرد$/, '$1 EGP per person'],
    [/^1 صاحب طلبوا من لينكك$/, '1 friend ordered from your link'],
    [/^(\d+) صاحب طلبوا من لينكك$/, '$1 friends ordered from your link'],
    [/^محفوظة على الجهاز · مفيش سوبابيز متظبط$/, 'Stored on this device · Supabase not configured'],
    [/^محفوظة على الجهاز · متزامنة مع سوبابيز$/, 'Stored on this device · synced with Supabase'],
    [/^1 مستني$/, '1 waiting'],
    [/^(\d+) مستني$/, '$1 waiting'],
    [/^1 شغال$/, '1 active'],
    [/^(\d+) شغال$/, '$1 active'],
    [/^1 فرد$/, '1 person'],
    [/^(\d+) أفراد$/, '$1 people'],
    [/^(\d+) من 5$/, '$1 of 5'],
    [/^(\d[\d,]*) ج للفرد$/, '$1 EGP per person'],
    [/^(\d[\d,]*) EGP للطلب$/, '$1 EGP per order'],
    [/^(\d[\d,]*) ج للطلب$/, '$1 EGP per order'],
    [/^1 ختم$/, '1 stamp'],
    [/^(\d[\d,]*) ختوم$/, '$1 stamps'],
    [/^1 طلب النهاردة$/, '1 order today'],
    [/^(\d[\d,]*) طلب النهاردة$/, '$1 orders today'],
    [/^1 شكوى مفتوحة$/, '1 open complaint'],
    [/^(\d[\d,]*) شكوى مفتوحة$/, '$1 open complaints'],
    [/^1 صنف تحت الحد$/, '1 item below par'],
    [/^(\d[\d,]*) صنف تحت الحد$/, '$1 items below par'],
    [/^1 موظف شغال$/, '1 active staff'],
    [/^(\d[\d,]*) موظف شغال$/, '$1 active staff'],
    [/^(\d[\d,]*) طلب · (\d+)$/, '$1 orders · $2'],
    [/^(\d[\d,]*) فاتورة · (\d+)$/, '$1 invoices · $2'],
    [/^\+(\d+)% عن امبارح$/, '+$1% vs yesterday'],
    [/^\+(\d+) عن امبارح$/, '+$1 vs yesterday'],
    [/^1 صنف اتباع$/, '1 item sold'],
    [/^(\d[\d,]*) صنف اتباع$/, '$1 items sold'],
    [/^الهدف (\d+) دقيقة$/, 'Target $1 min'],
    [/^محتاجة متابعة$/, 'Needs follow-up'],
    [/^كله تمام$/, 'All good'],
    [/^بتتحدث لوحدها$/, 'Updates itself'],
    [/^متزامن$/, 'Synced']
  ];

  var CUISINE = { 'كشري': 'Koshary', 'مشويات': 'Grills', 'بحري': 'Seafood' };

  /* دفعة ترجمة شاملة */
  Object.assign(D, {
    'البيت': 'Home',
    'الشغل': 'Work',
    'المطعم بيحدد أقصى عدد للترابيزة': 'The restaurant sets the max per table',
    'المطعم بياخد تأمين 100 EGP يتحسب من الفاتورة، عشان يقلل الغياب. لو عايز تحجز من غير تأمين كلّم المطعم.': 'The restaurant takes a 100 EGP deposit that comes off your bill, to cut no-shows. If you would rather book without a deposit, call the restaurant.',
    'تفاصيل': 'Details',
    'إجمالي التوصيلات': 'Total deliveries',
    'هذا الأسبوع': 'This week',
    'بيتحسب كل أسبوع، والشهر الأول مجاني. اللي مش بيسدد بيتوقف عن استقبال الطلبات.': 'Charged weekly. The first month is free. If you do not pay, you stop getting orders.',
    'بيتبع تليفونك': 'Follows your phone',
    'مفيش توصيلات شغالة': 'No active deliveries',
    'خلصت': 'Done',
    'لسه مخلصتش توصيلات': 'No completed deliveries yet',
    'ابعت الطلب لمندوب': 'Send the order to a rider',
    'نسبة %': 'Percent %',
    'مبلغ ثابت': 'Fixed amount',
    'كود': 'Code',
    'لحد': 'Ends',
    'إضافة': 'Add',
    'QR الترابيزة محتاج لينك الموقع': 'The table QR needs a site link',
    'حدد لينك الموقع من الإعدادات (أو من الخانة فوق) الأول، وبعدها نقدر نطبع QR لكل ترابيزة.': 'Set the site link in settings (or in the box above) first, then you can print a QR for each table.',
    'موظف جديد': 'New staff member',
    'الكمية التالفة': 'Wasted quantity',
    'سجّل': 'Record',
    'الكمية بتتخصم من المخزون، وبتتحسب في تكلفة الهالك بسعر الشراء.': 'The quantity comes off inventory and is counted as waste at purchase price.',
    '@title=مزامنة حيّة': 'Live sync',
    '@aria-label=إشعارات': 'Notifications',
    'بسعر الشراء': 'At purchase price',
    'هالك': 'Waste',
    '@placeholder=دوّر على صنف': 'Search an item',
    'العروض والخصومات': 'Offers & discounts',
    'تقييم': 'Review',
    'الشكاوى': 'Complaints',
    'اتكلمت مع العميل · اقفلها': 'Spoke to the customer · Close it',
    'المطعم والدفع والطباعة': 'Restaurant, payment & printing',
    'على الجهاز': 'On this device',
    'كل موظف بيدخل بكوده، وكل دور شايف اللي يخصه: الكاشير على الطلبات، الشيف على التحضير، مدير الفرع على كل حاجة. الكود الحقيقي والصلاحيات بيتفعّلوا مع سوبابيز.': 'Each staff member signs in with their code, and each role sees what it needs: the cashier gets orders, the chef gets prep, the branch manager gets everything. Real codes and permissions switch on with Supabase.',
    'لينك الموقع (اللي الموبايل هيفتحه)': 'Site link (the one the phone opens)',
    'لسه مفيش لينك': 'No link yet',
    'حط لينك الموقع الحقيقي اللي بيفتح من موبايل العميل، وبعدها نقدر نطبع QR لكل ترابيزة. اللينك اللي على الترابيزة لازم يشتغل من أي موبايل، مش من شبكة المطعم بس.': 'Put the real site link that opens from a customer phone, then you can print a QR for each table. The link on the table has to work from any phone, not just inside the restaurant network.',
    'الـQR بيحمل اللينك ده + رقم الترابيزة، ففتحه بيفتح المنيو والطلب على ترابيزة رقمها متثبت.': 'The QR carries this link plus the table number, so opening it opens the menu and the order on that exact table.',
    'الترابيزة بتتحول لمشغولة لوحدها لما طلب عليها، وبترجع فاضية لما الطلب يتم.': 'A table turns busy on its own when an order lands on it, and goes back to free when the order is done.',
    '@title=تغيير الحالة': 'Change status',
    'البيت / الشغل': 'Home / Work',
    'النهاردة': 'Today',
    'بكرة': 'Tomorrow',
    'أفراد': 'people',
    'ترابيزة': 'table',
    'طاولة': 'table',
    'فاضية': 'free',
    'مشغولة': 'busy',
    'مشغولة أو محجوزة': 'busy or reserved',
    'شغال': 'active',
    'تحت الحد': 'below par',
    'عرض شغال': 'active offer',
    'أقسام': 'sections',
    'لسه متدفعهش': 'unpaid',
    'لسه متدفعتش': 'unpaid',
    'عادي': 'Standard',
    'أول 5 صفوف': 'Top 5 rows',
    'من': 'From',
    'إلى': 'to',
    'مستني': 'Waiting',
    'قايمة الانتظار': 'Waiting list',
    'نادي': 'Call',
    'شيل': 'Remove',
    'الصنف': 'Item',
    'الكمية': 'Quantity',
    'الوحدة': 'Unit',
    'سعر الشراء': 'Purchase price',
    'حد التنبيه': 'Alert at',
    'العنوان': 'Title',
    'النوع': 'Type',
    'القيمة': 'Value',
    'مسح': 'Delete',
    'رد': 'Reply',
    'اكتب رد': 'Write a reply',
    'لينك الموقع': 'Site link',
    'مفتوح الآن': 'Open now',
    'مقفول': 'Closed',
    'البيانات على الجهاز': 'Data on this device',
    'متصل بسوبابيز': 'Connected to Supabase',
    'سوبابيز': 'Supabase',
    'إيصال': 'Receipt',
    'تسجيل': 'entry',
    'صنف مخزون': 'Inventory item',
    'تعديل صنف مخزون': 'Edit inventory item',
    'تسجيل هالك': 'Record waste',
    'كجم': 'kg',
    'لتر': 'L',
    'علبة': 'cans',
    'جم': 'g',
    'مم': 'mm',
    'المدير': 'Manager',
    'مدير فرع': 'Branch manager',
    'مدير صالة': 'Floor manager',
    'كاشير': 'Cashier',
    'شيف': 'Chef',
    'وايتر': 'Waiter',
    'مندوب': 'Rider',
    'الدور': 'Role',
    'الكود': 'Code',
    'الموبايل': 'Mobile',
    'الاسم': 'Name',
    'حفظ': 'Save',
    'مفيش مناديب شغالين': 'No riders are active',
    'الطلب اتبعت لـ': 'Order sent to',
    'مفيش طلبات متاحة دلوقتي — هيتحدث لوحده': 'No orders right now, it updates on its own',
    'العنوان مش مكتوب': 'No address written',
    'الطلب بقى عليك ·': 'The order is yours ·',
    'تم التسليم · اتضاف': 'Delivered · added',
    'لحسابك': 'to your account',
    'متزامنة مع سوبابيز': 'Synced with Supabase',
    'مفيش سوبابيز متظبط': 'Supabase is not set up',
    'الميزانية صغيرة على عدد الأفراد ده — زوّد المبلغ أو قلّل العدد': 'The budget is tight for this many people. Raise the amount or lower the headcount',
    'اكتب موبايل صح (١١ رقم)': 'Write a valid mobile (11 digits)',
    'مرفوضة من المتصفح': 'Rejected by the browser',
    'مفيش نتايج للبحث ده': 'No results for this search',
    'مفيش أصناف بالبحث ده': 'No items match this search',
    'نشويات': 'Carbs',
    'رقم الموبايل ناقص': 'Mobile number missing',
    'اتشال الخصم': 'Discount removed',
    'كود الموظف بيحدد الصلاحيات. هنا تجريبي — أي كود بيدخل.': 'The staff code sets permissions. Here it is a trial, any code gets in.',
    'اختار اسمك من المناديب.': 'Pick your name from the riders.',
    'اكتب اسمك ورقمك عشان طلباتك تتحفظ.': 'Write your name and number so your orders are saved.',
    '— موقوف': '— suspended',
    'محتاجة متابعة': 'Needs follow-up',
    'كله تمام': 'All good',
    'الهدف 12 دقيقة': 'Target 12 minutes',
    '+9 عن امبارح': '+9 vs yesterday',
    '+12% عن امبارح': '+12% vs yesterday',
    'صنف اتباع': 'items sold',
    'مجدول': 'Scheduled',
    'من المنيو؟': 'from the menu?',
    'لسه مفيش تقييمات': 'No reviews yet',
    'مفيش شكاوى': 'No complaints',
    'الإشعارات اتفعّلت — هتسمع صوت وتشوف تنبيه مع كل طلب': 'Notifications are on. You will hear a sound and see an alert with every order',
    'اتضاف للسلة ·': 'Added to cart ·',
    'مفيش أصناف': 'No items',
    'خلص': 'Sold out',
    'متاح': 'Available',
    'شكوى': 'Complaint',
    'طلب': 'order',
    'أصناف': 'items',
    'صنف': 'item',
    'قسم': 'section',
    'موظف': 'staff member',
    'فاتورة': 'invoice',
    'مرة': 'time',
    'نقطة': 'point',
    'يوم': 'day'
  });


  /* مفاتيح الأزرار اللي كانت متسجلة ببادئة الخاصية + صيغ العملة */
  Object.assign(D, {
    'مزامنة حيّة': 'Live sync',
    'تغيير الحالة': 'Change status',
    'دوّر على صنف': 'Search an item',
    'دوّر في منيو': 'Search the menu of',
    'إيصال': 'Receipt',
    'الإشعارات': 'Notifications',
    'إشعارات': 'Notifications',
    'الحساب': 'Account',
    'السلة': 'Cart',
    'خروج': 'Sign out',
    'الوضع الليلي': 'Dark mode',
    'المطعم بياخد تأمين 100 ج يتحسب من الفاتورة، عشان يقلل الغياب. لو عايز تحجز من غير تأمين كلّم المطعم.': 'The restaurant takes a 100 EGP deposit that comes off your bill, to cut no-shows. If you would rather book without a deposit, call the restaurant.',
    'المطعم بياخد تأمين 100 EGP يتحسب من الفاتورة، عشان يقلل الغياب. لو عايز تحجز من غير تأمين كلّم المطعم.': 'The restaurant takes a 100 EGP deposit that comes off your bill, to cut no-shows. If you would rather book without a deposit, call the restaurant.'
  });

  /* مفاتيح الأزرار اللي كانت متسجلة ببادئة الخاصية + صيغ العملة */
  Object.assign(D, {
    'السعر (ج.م)': 'Price (EGP)', 'السعر': 'Price',
    'لحمة (جم)': 'Beef (g)', 'فراخ (جم)': 'Chicken (g)', 'رز (جم)': 'Rice (g)',
    'كالوري': 'Calories', 'متاح؟': 'Available?', 'الصورة': 'Photo',
    'تعديل صنف': 'Edit item', 'صنف جديد': 'New item', 'القسم': 'Section',
    'اسمك': 'Your name', 'اكتب رد': 'Write a reply', 'رد': 'Reply',
    'الكمية التالفة': 'Wasted quantity', 'سجّل': 'Record',
    'موظف جديد': 'New staff member', 'عرض جديد': 'New offer',
    'صنف مخزون': 'Inventory item', 'تعديل صنف مخزون': 'Edit inventory item',
    'تسجيل هالك': 'Record waste', 'إضافة': 'Add', 'مسح': 'Delete',
    'لحد': 'Ends', 'كود': 'Code', 'العنوان': 'Title', 'النوع': 'Type', 'القيمة': 'Value',
    'نسبة %': 'Percent %', 'مبلغ ثابت': 'Fixed amount', 'توصيل مجاني': 'Free delivery',
    'لينك الموقع': 'Site link', 'حفظ اللينك': 'Save link',
    'قايمة الانتظار': 'Waiting list', 'نادي': 'Call', 'شيل': 'Remove',
    'الطاولات و QR': 'Tables & QR', 'اطبع كل QR': 'Print all QR', 'طاولة': 'Table'
  });

  /* رسائل التنبيه والتأكيد */
  Object.assign(D, {
    'اتضاف للسلة · ': 'Added to cart · ',
    'السلة فيها طلبات من مطعم تاني. نفضّيها ونبدأ من ': 'Your cart has items from another restaurant. Clear it and start from ',
    'السعر لازم يكون رقم (صفر أو أكتر)': 'Price has to be a number (0 or more)',
    'الطلب اتبعت لـ ': 'Order sent to ',
    'تمسح ': 'Delete ',
    'طلب جديد · ': 'New order · ',
    'اكتب قيمة العرض': 'Write the offer value',
    'الكمية لازم تكون رقم (صفر أو أكتر)': 'Quantity has to be a number (0 or more)',
    'الكود ده مستخدم في عرض تاني: ': 'That code is already used by another offer: ',
    'الكود ده مستخدم، اختار كود تاني': 'That code is taken, pick another one',
    'الكود لازم يكون من ٣ لـ ٦ أرقام': 'The code has to be 3 to 6 digits',
    'اللينك لازم يبدأ بـ https://': 'The link has to start with https://',
    'الموبايل لازم يبدأ بـ 0 ويكون ١٠ أو ١١ رقم': 'The mobile has to start with 0 and be 10 or 11 digits',
    'النسبة لازم تكون من ١ لـ ١٠٠': 'The percent has to be between 1 and 100',
    'تاريخ النهاية قبل البداية': 'The end date is before the start date',
    'حد التنبيه لازم يكون رقم': 'The alert level has to be a number',
    'حدد لينك الموقع في الإعدادات الأول': 'Set the site link in settings first',
    'سعر الشراء لازم يكون رقم': 'The purchase price has to be a number',
    'الطلب بقى عليك · ': 'The order is yours · ',
    'تم التسليم · اتضاف ': 'Delivered · added ',
    'من المنيو؟': 'from the menu?'
  });

  Object.assign(D, {
    'لوحة المطعم': 'Restaurant panel',
    'الطلبات الحية': 'Live orders'
  });

  Object.assign(D, { 'اتضاف للسلة': 'Added to cart' });

  Object.assign(D, {
    'اتقبل': 'Accepted',
    'الطلب رجع للسلة': 'Order added back to your cart',
    'الأصناف دي مش متاحة دلوقتي': 'Those items are not available right now',
    'نفضّي وحط': 'Clear and add',
    'كود الموظف': 'Staff code',
    'الموظف': 'Staff member',
    'إدارة المطعم على اللابتوب': 'Restaurant admin is built for a laptop',
    'لوحة الطلبات والمنيو والفواتير والمخزون محتاجة شاشة كبيرة': 'The order board, menu, invoices and inventory need a bigger screen',
    'افتح على أي حال': 'Open anyway',
    'صفحة العميل': 'Customer side',
    'الدخول التجريبي شغال على الجهاز. الحساب الحقيقي وكلمة السر وصلاحيات كل موظف بيتفعّلوا مع سوبابيز.': 'Sign-in here is a trial that runs on this device. Real accounts, passwords and per-staff permissions switch on with Supabase.',
    'الاسم والموبايل مطلوبين': 'Name and mobile are required',
    'الشاشة دي معمولة للكاشير على شاشة ١١ بوصة أو أكبر. شاشات العميل والمناديب شغالة على الموبايل عادي، والإعدادات وإدارة المطعم بيفتحوا من الموبايل برضه.': 'This screen is built for the cashier on an 11-inch screen or larger. The customer and rider screens work on a phone, and settings and restaurant admin open on a phone too.',
    'حط لينك الموقع في الخانة اللي فوق واحفظه، وبعدها نقدر نطبع QR لكل ترابيزة.': 'Put the site link in the box above and save it, then you can print a QR for each table.'
  });

  Object.assign(D, {
    'الطلبات متوقفة لحد': 'Orders paused until',
    'إيقاف الطلبات مؤقتًا': 'Pause orders',
    'وقّف لحد الميعاد ده': 'Pause until then',
    'رجّع الطلبات دلوقتي': 'Resume orders now',
    'من': 'From', 'لحد': 'Until',
    'أضف أصناف': 'Add items', 'أضف أصناف للطلب': 'Add items to the order',
    'اطلب من المطعم تاني': 'Order from this restaurant again',
    'اختار اللي تحبه وضيفه، وهيتبعت على نفس الطلب': 'Pick what you want, it goes onto the same order',
    'مفيش طاولة فاضية للعدد ده': 'No free table for that many people',
    'قلّل عدد الأفراد أو غيّر الوقت، أو كلّم المطعم.': 'Lower the headcount, change the time, or call the restaurant.',
    'وقت البداية': 'Start time', 'الساعة': 'Hour', 'الدقيقة': 'Minute', 'مدة الحجز': 'Duration',
    'ساعة': '1 hour', 'ساعة ونص': '1.5 hours', 'ساعتين': '2 hours', '٣ ساعات': '3 hours',
    'وقت البداية بأي دقيقة داخل مواعيد المطعم': 'Any minute inside the restaurant hours',
    'الطاولة دي مش فاضية، اختار طاولة تانية': 'That table is taken, pick another one',
    'اتضافت على طلبك': 'Added to your order'
  });

  Object.assign(D, {
    'اسأل لمّة': 'Ask Lamma',
    'ميزانية أو دايت أو العروض أو طلبك': 'Budget, diet, offers or your order',
    'مساعد لمّة': 'Lamma assistant',
    'مساعد تجريبي بيشتغل بقواعد على بيانات المطاعم، مش ذكاء اصطناعي حقيقي.': 'A trial assistant that runs on rules over the restaurant data, not real AI.',
    'اكتب سؤالك': 'Type your question',
    'رشحلي أكل بميزانية 200 جنيه': 'Suggest a meal for 200 EGP',
    'عايز حاجة دايت': 'Something light',
    'عايز بروتين عالي': 'High protein',
    'إيه العروض؟': 'What offers are on?',
    'مين مفتوح دلوقتي؟': 'Who is open now?',
    'طلبي فين؟': 'Where is my order?'
  });

  Object.assign(D, {
    'إنشاء حساب': 'Create account', 'تسجيل الدخول': 'Sign in', 'دخول': 'Sign in',
    'إنشاء الحساب والدخول': 'Create account and sign in', 'المحافظة': 'Governorate',
    'رقم الموبايل': 'Mobile number', 'العنوان': 'Address', 'دخول سريع': 'Quick entry',
    'اتفرج واطلب من غير ما تسجل': 'Look around and order without signing up',
    'دخول الموظفين والإدارة': 'Staff and admin entry',
    'برقم المطعم والرقم السري الشخصي': 'With the restaurant ID and your personal secret',
    'رقم المطعم (ID)': 'Restaurant ID', 'كلمة السر': 'Password',
    'ترتيب الصالة': 'Hall layout', 'اسحب الطاولة لمكانها، واختارها من الرسمة تعدّل بياناتها': 'Drag a table to its place, then tap it to edit',
    'تعديل الطاولة المختارة': 'Edit selected table', 'مسح المختارة': 'Delete selected',
    'مفيش طاولة مختارة': 'No table selected', 'بيانات الطاولة': 'Table details',
    'رقم أو اسم': 'Number or name', 'اتحفظ مكان الطاولة': 'Table position saved',
    'اتضافت طاولة، اسحبها لمكانها': 'Table added, drag it into place',
    'اختار طاولة من الرسمة الأول': 'Pick a table on the drawing first',
    'الطاولة مشغولة، اقفل حسابها الأول': 'That table is busy, close its bill first',
    'تمسح الطاولة دي من الصالة؟': 'Delete this table from the hall?',
    'اختار طاولتك من رسمة الصالة': 'Pick your table on the hall drawing'
  });

  Object.assign(D, {
    'نظرة عامة': 'Overview', 'طلبات النهاردة': "Today's orders", 'إجمالي الطلبات': 'Total orders',
    'متوسط الفاتورة': 'Average ticket', 'شكاوى مفتوحة': 'Open complaints', 'محتاجة متابعة': 'needs follow-up',
    'كله تمام': 'All good', 'قيمة المخزون': 'Stock value', 'تكلفة الهالك': 'Waste cost',
    'أصناف تحت الحد': 'Items below par', 'قرب ينتهي': 'Expiring soon', 'الأكتر مبيعًا': 'Best sellers',
    'محتاج انتباهك': 'Needs your attention', 'إيراد النهاردة': "Today's revenue",
    'كل أرقام المطعم في صفحة واحدة': 'Every number in one page',
    'المخزون تمام، مفيش أصناف تحت الحد الأدنى.': 'Stock is fine, nothing below par.',
    'مفيش أصناف قرب تنتهي.': 'Nothing is close to expiring.',
    'لسه مفيش طلبات النهاردة تحدد الأكتر مبيعًا.': 'No orders yet today to rank best sellers.',
    'الأرقام بتتحدث من نفس بيانات الإدارة.': 'These numbers come from the same admin data.',
    'انتهت': 'Expired', 'التفاصيل': 'Details',
    'رسمة الصالة (اختياري)': 'Hall layout (optional)',
    'ارفع صورة الصالة': 'Upload a photo of the hall', 'ابدأ من صفحة فاضية': 'Start from a blank page',
    'تعديل المختارة': 'Edit selected', 'مسح المختارة': 'Delete selected', 'مسح الرسمة': 'Clear layout',
    'اسحب أي طاولة لمكانها، والتغيير بيتحفظ لوحده': 'Drag any table to its place, it saves itself',
    'ارفع صورة المكان وحط الطاولات عليها، والعميل هيشوف نفس الرسمة': 'Upload a photo of the place and place the tables on it; the customer sees the same drawing',
    'لو مفيش رسمة، العميل بيشوف الطاولات الفاضية كقايمة. أول ما تحط رسمة، بيشوفها هو كمان.': 'Without a layout the customer sees free tables as a list. Once you add one, he sees it too.',
    'لو المطبخ زحمة، وقّف الطلبات لفترة وحددها، وترجع لوحدها في ميعادها.': 'If the kitchen is busy, pause orders for a period; they come back on their own.',
    'أضف دور من عندك': 'Add your own role',
    'أي دور جديد بيظهر في جدول الصلاحيات وفي اختيار الدور عند إضافة موظف.': 'A new role shows up in the permission matrix and in the staff role picker.',
    'أضف الدور': 'Add role', 'مشرف تيك أوت': 'Takeaway supervisor', 'اكتب اسم الدور': 'Write the role name',
    'الدور ده موجود': 'That role already exists',
    'الحضور': 'Attendance', 'تسجيل حضور': 'Clock in', 'تسجيل انصراف': 'Clock out',
    'في الشغل من': 'On shift since', 'مفيش تسجيلات حضور لسه': 'No attendance records yet',
    'ولّد كلمة سر': 'Generate password', 'اكتبها بنفسك': 'Set it yourself',
    'بيانات الطاولة': 'Table details', 'رقم أو اسم': 'Number or name', 'عدد الأفراد': 'People',
    'صغيرة على العدد': 'too small for the party', 'مختارة:': 'Selected:',
    'مالك مطعم': 'Restaurant owner', 'مدير كل الفروع': 'All-branches manager',
    'مخزن ومشتريات': 'Store and purchasing', 'موارد بشرية': 'Human resources',
    'مندوب': 'Rider', 'ويتر': 'Waiter', 'شيف': 'Chef', 'كاشير': 'Cashier',
    'مدير فرع': 'Branch manager', 'مدير صالة': 'Floor manager',
    'الإعدادات': 'Settings', 'الطلبات': 'Orders', 'المخزون': 'Inventory',
    'الطلبات متوقفة مؤقتًا': 'Orders are paused', 'رجّع الطلبات': 'Resume orders'
  });

  Object.assign(D, {
    'الطاولات المتاحة': 'Free tables',
    'امسح كود الطاولة': 'Scan the table code',
    'وجّه الكاميرا ناحية الكود اللي على الطاولة. الكود فيه المطعم ورقم الطاولة، فمفيش حاجة تختارها.': 'Point the camera at the code on the table. The code carries the restaurant and the table number, so there is nothing to choose.',
    'محاكاة: الكاميرا الحقيقية مش شغالة في النسخة دي': 'Simulation: the real camera is not active in this build',
    'الكود اللي على الطاولة': 'The code on the table',
    'امسح الكود': 'Scan code',
    'بعد المسح بيفتح منيو المطعم على طاولتك، وتقدر تطلب وتأكد، ورقم الطاولة بيظهر على الطلب. الأكواد الحقيقية بيطبعها المطعم من إدارة المطعم.': 'After scanning, the menu opens on your table, you order and confirm, and the table number shows on the order. Real codes are printed by the restaurant from the admin.',
    'مثلاً: مشرف تيك أوت': 'e.g. Takeaway supervisor',
    'أضف دور من عندك': 'Add your own role'
  });

  /* جمع: رقم + اسم */
  var PL = {
    'طلب': ['order', 'orders'], 'أصناف': ['item', 'items'], 'صنف': ['item', 'items'],
    'طاولة': ['table', 'tables'], 'ترابيزة': ['table', 'tables'], 'فاتورة': ['invoice', 'invoices'],
    'عرض': ['offer', 'offers'], 'موظف': ['staff member', 'staff members'], 'تقييم': ['review', 'reviews'],
    'شكوى': ['complaint', 'complaints'], 'أفراد': ['person', 'people'], 'فرد': ['person', 'people'],
    'نقطة': ['point', 'points'], 'مرة': ['time', 'times'], 'يوم': ['day', 'days'], 'ساعة': ['hour', 'hours'],
    'دقيقة': ['minute', 'minutes'], 'قسم': ['section', 'sections'], 'تسجيل': ['entry', 'entries'],
    'حجز': ['booking', 'bookings'], 'توصيل': ['delivery', 'deliveries'], 'مطعم': ['restaurant', 'restaurants']
  };

  function tr(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return null;
    if (D[s]) return D[s];
    if (s.indexOf('·') >= 0) { var tp0 = trParts(s); if (tp0 != null) return tp0; }
    // النص ممكن يكون اتغيّر فيه رمز العملة قبل الترجمة
    var alt = s.replace(/EGP/g, 'ج').replace(/\s(g|kg|L|cans|mm)\b/g, ' $1');
    if (alt !== s) {
      var alt2 = alt.replace(/\s(g|kg|L|cans|mm)\b/g, function (m, u) { return u === 'g' ? ' جم' : u === 'kg' ? ' كجم' : u === 'L' ? ' لتر' : u === 'cans' ? ' علبة' : ' مم'; });
      if (D[alt2]) return D[alt2];
    }
    var r = rule(s);
    if (r) return s.replace(r.re, r.rep);
    var m = s.match(/^(\d+)\s+(.+)$/);
    if (m && PL[m[2]]) return m[1] + ' ' + (Number(m[1]) === 1 ? PL[m[2]][0] : PL[m[2]][1]);
    return null;
  }

  /* جملة مركّبة بـ · بنترجم كل جزء لوحده */
  function trParts(s) {
    if (s.indexOf('·') < 0) return null;
    var parts = s.split('·'), hit = 0;
    var out = parts.map(function (p) {
      var t = tr(p);
      if (t == null) return p.trim();
      hit++;
      return t;
    });
    return hit ? out.join(' · ') : null;
  }

  function rule(s) {
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(s)) return { re: RULES[i][0], rep: RULES[i][1] };
    }
    return null;
  }

  function apply(root) {
    var html = document.documentElement;
    html.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    html.setAttribute('lang', lang);
    if (lang === 'ar') return;   // العربي هو الأصل، مفيش ترجمة عكسية
    var scope = root || document.body;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
    var node, batch = [];
    while ((node = walker.nextNode())) {
      if (node.parentNode && SKIP[node.parentNode.tagName]) continue;
      var raw = node.nodeValue;
      var key = raw.trim();
      if (!key) continue;
      var t = tr(key);
      if (t != null) { batch.push([node, raw, t]); continue; }
      var tp = trParts(key);
      if (tp != null) batch.push([node, raw, tp]);
    }
    batch.forEach(function (b) {
      b[0].nodeValue = b[1].replace(b[1].trim(), b[2]);
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[placeholder],[title],[aria-label]'), function (el) {
      ['placeholder', 'title', 'aria-label'].forEach(function (at) {
        var v = el.getAttribute(at);
        if (!v) return;
        var t = tr(v);
        if (t == null) t = trParts(v);
        if (t != null) el.setAttribute(at, t);
      });
    });
    // وحدات الوزن جوه أي جملة
    var walkerU = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
    var nu;
    while ((nu = walkerU.nextNode())) {
      var v = nu.nodeValue;
      if (!v || !/[\u0600-\u06FF]/.test(v)) continue;
      var nv = v
        .replace(/(\d)\s*كجم(?![\u0600-\u06FF])/g, '$1 kg')
        .replace(/(\d)\s*لتر(?![\u0600-\u06FF])/g, '$1 L')
        .replace(/(\d)\s*علبة(?![\u0600-\u06FF])/g, '$1 cans')
        .replace(/(\d)\s*مم(?![\u0600-\u06FF])/g, '$1 mm')
        .replace(/(\d)\s*جم(?!\.)/g, '$1 g')
        .replace(/(\d)\s*مل(?![\u0600-\u06FF])/g, '$1 ml');
      if (nv !== v) nu.nodeValue = nv;
    }
    // رمز العملة جوه أي جملة
    var walker2 = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
    var n2;
    while ((n2 = walker2.nextNode())) {
      if (n2.nodeValue && n2.nodeValue.indexOf('ج.م') >= 0) n2.nodeValue = n2.nodeValue.replace(/ج\.م/g, 'EGP');
      if (n2.nodeValue && /(\d)\s*ج(\s|$)/.test(n2.nodeValue)) n2.nodeValue = n2.nodeValue.replace(/(\d)\s*ج(\s|$)/g, '$1 EGP$2');
    }
    Array.prototype.forEach.call(scope.querySelectorAll('option'), function (el) {
      var k = (el.textContent || '').trim();
      if (D[k]) el.textContent = D[k];
    });
  }

  function btn(extra) {
    return '<button class="iconbtn ' + (extra || '') + '" data-act="lang" aria-label="Language" title="Language">' +
      '<span style="font-weight:800;font-size:' + (extra ? '12px' : '12px') + ';letter-spacing:.5px">' + (lang === 'ar' ? 'EN' : 'AR') + '</span></button>';
  }

  // زرار اللغة في أي شاشة
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act="lang"]');
    if (!el) return;
    toggle();
    if (window.U && U.render) U.render();
  });

  function cuisine(x) { return lang === 'en' ? (CUISINE[x] || x) : x; }

  return { get: get, set: set, toggle: toggle, t: t, apply: apply, btn: btn, money: money, cuisine: cuisine, dict: D };
})();
