#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
测试 PaddleOCR 服务
"""

import requests
import sys
import os

def test_health():
    """测试健康检查接口"""
    print("=" * 50)
    print("测试 1: 健康检查")
    print("=" * 50)
    try:
        response = requests.get('http://127.0.0.1:5000/health', timeout=5)
        if response.status_code == 200:
            print("✅ 服务运行正常!")
            print(f"响应: {response.json()}")
            return True
        else:
            print(f"❌ 服务异常,状态码: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ 无法连接到服务!")
        print("请确保已运行: python ocr_server.py")
        return False
    except Exception as e:
        print(f"❌ 错误: {str(e)}")
        return False

def test_ocr(image_path):
    """测试 OCR 识别"""
    print("\n" + "=" * 50)
    print("测试 2: OCR 识别")
    print("=" * 50)
    
    if not os.path.exists(image_path):
        print(f"❌ 图片文件不存在: {image_path}")
        return False
    
    print(f"图片路径: {image_path}")
    
    try:
        response = requests.post(
            'http://127.0.0.1:5000/ocr',
            json={'image_path': image_path},
            timeout=30
        )
        
        if response.status_code == 200:
            data = response.json()
            if data.get('success'):
                print("✅ OCR 识别成功!")
                print(f"识别行数: {data.get('lines_count')}")
                print(f"识别文本:\n{data.get('text')}")
                return True
            else:
                print(f"❌ OCR 识别失败: {data.get('error')}")
                return False
        else:
            print(f"❌ 请求失败,状态码: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ 错误: {str(e)}")
        return False

if __name__ == '__main__':
    print("\n🔍 PaddleOCR 服务测试工具\n")
    
    # 测试健康检查
    if not test_health():
        sys.exit(1)
    
    # 测试 OCR (如果提供了图片路径)
    if len(sys.argv) > 1:
        image_path = sys.argv[1]
        test_ocr(image_path)
    else:
        print("\n" + "=" * 50)
        print("提示: 可以传入图片路径来测试 OCR 识别")
        print("用法: python test_ocr.py <图片路径>")
        print("=" * 50)
    
    print("\n✅ 测试完成!\n")
