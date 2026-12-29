import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import styles from './WesternFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function SMFGIndiaCreditFinalReport() {
  const location = useLocation()
  const [formData, setFormData] = useState(() => location.state?.formData ?? {})
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedReportId, setSavedReportId] = useState(null)
  const reportRef = useRef(null)

  useEffect(() => {
    console.log('=== FINAL REPORT LOADED ===');
    console.log('Location state:', location.state);
    console.log('Form data from state:', location.state?.formData);
    console.log('Number of fields received:', Object.keys(location.state?.formData || {}).length);
    if (location.state?.formData && Object.keys(location.state.formData).length > 0) {
      console.log('Setting form data in final report...');
      console.log('Sample fields from navigation:', {
        applicantsName: location.state.formData.applicantsName,
        dateOfTechnicalInitiation: location.state.formData.dateOfTechnicalInitiation,
        proposalIdApplicationNo: location.state.formData.proposalIdApplicationNo
      });
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('⚠️ No form data received from navigation state');
    }
  }, [location.state])

  const pdfFileName = useMemo(() => {
    const safe = (v) =>
      String(v || '')
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60)
    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')
    const base =
      safe(formData.proposalIdApplicationNo) ||
      safe(formData.applicantsName) ||
      `report_${yyyy}${mm}${dd}`
    return `TECHNICAL_VALUATION_${base}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.proposalIdApplicationNo])

  const handleSaveReport = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) { toast.error('Please login to save the report'); return; }
      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };
      const formId = location.state?.formId || savedReportId;
      if (!formId) { toast.error('No form ID found. Please start from the form page.'); return; }
      const response = await axios.put(`${API_BASE_URL}/ausmall-finance-form/${formId}`, reportData);
      setSavedReportId(formId);
      toast.success('Final Report saved successfully!');
      console.log('Report saved:', response.data);
    } catch (error) {
      console.error('Error saving report:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save report';
      toast.error(`Save failed: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper: prepare a cloned table element for clean PDF rendering
  const prepareTableClone = (tableEl, clonedDoc) => {
    clonedDoc.querySelectorAll('button').forEach(btn => { btn.style.display = 'none' })
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) { parent.style.display = 'none' } else { input.style.display = 'none' }
    })
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) label.style.display = 'none'
    })
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        let valid = false
        row.querySelectorAll('img').forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'
      cell.style.color = '#000000'
      cell.style.border = '1px solid #000000'
      cell.style.padding = '8px'
    })
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'; img.style.visibility = 'visible'; img.style.opacity = '1'
      if (img.dataset.fixed) {
        // html2canvas does not support object-fit, so lay out the "contain" fit with explicit pixel sizes
        const boxW = parseFloat(img.dataset.boxw)
        const nw = parseFloat(img.dataset.nw)
        const nh = parseFloat(img.dataset.nh)
        const boxH = 300
        if (boxW && nw && nh) {
          const scale = Math.min(boxW / nw, boxH / nh)
          const w = nw * scale
          const h = nh * scale
          img.style.width = `${w}px`
          img.style.height = `${h}px`
          img.style.maxWidth = 'none'
          img.style.objectFit = 'fill'
          img.style.margin = `${(boxH - h) / 2 + 10}px 0 0 ${(boxW - w) / 2}px`
          img.style.backgroundColor = 'transparent'
          const wrap = img.parentElement
          if (wrap) {
            wrap.style.height = `${boxH + 10}px`
            wrap.style.overflow = 'hidden'
          }
        }
        return
      }
      img.style.maxWidth = '100%'; img.style.height = 'auto'
    })
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'; caption.style.captionSide = 'top'; caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'; caption.style.margin = '0'; caption.style.border = 'none'; caption.style.width = '100%'; caption.style.textAlign = 'center'
    })
  }

  // Height (px) of canvas content, ignoring blank white rows at the bottom
  const getContentHeightPx = (canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const w = canvas.width
    const step = 40
    let bottom = canvas.height
    while (bottom > 0) {
      const h = Math.min(step, bottom)
      const data = ctx.getImageData(0, bottom - h, w, h).data
      for (let y = h - 1; y >= 0; y--) {
        const rowStart = y * w * 4
        for (let x = 0; x < w * 4; x += 4) {
          if (data[rowStart + x] < 250 || data[rowStart + x + 1] < 250 || data[rowStart + x + 2] < 250) return bottom - h + y + 1
        }
      }
      bottom -= h
    }
    return 0
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isDownloadingPdf) return
    setIsDownloadingPdf(true)
    try {
      const prevScrollX = window.scrollX
      const prevScrollY = window.scrollY
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 600))
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 8
      const contentWidthMm = pageWidth - margin * 2
      const contentHeightMm = pageHeight - margin * 2
      let pageIndex = 0
      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue
        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })
        let tableCanvas = await html2canvas(tableEl, {
          scale: 1.5,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: 0,
          scrollY: -window.scrollY,
          windowWidth: tableEl.scrollWidth,
          windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth,
          height: tableEl.scrollHeight,
          imageTimeout: 15000,
          removeContainer: true,
          foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => {
            clonedEl.style.margin = '0'
            clonedEl.style.padding = '0'
            prepareTableClone(clonedEl, clonedDoc)
          },
        })
        if (!tableCanvas.width || !tableCanvas.height) continue
        // The canvas height comes from the original table, but the clone is shortened
        // (hidden buttons / removed photo rows), leaving a blank tail that can spill
        // onto an extra blank page. Crop it, and skip fully blank captures.
        const contentPx = getContentHeightPx(tableCanvas)
        if (!contentPx) continue
        if (contentPx < tableCanvas.height) {
          const cropped = document.createElement('canvas')
          cropped.width = tableCanvas.width
          cropped.height = contentPx
          cropped.getContext('2d', { alpha: false }).drawImage(tableCanvas, 0, 0)
          tableCanvas = cropped
        }
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm
        if (tableHeightMm <= contentHeightMm) {
          if (pageIndex > 0) pdf.addPage()
          pdf.addImage(tableCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, tableHeightMm, undefined, 'FAST')
          pageIndex++
        } else {
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0
          while (renderedPx < tableCanvas.height) {
            const slicePx = Math.min(pageSlicePx, tableCanvas.height - renderedPx)
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'
            sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.75), 'JPEG', margin, margin, contentWidthMm, slicePx / pxPerMm, undefined, 'FAST')
            renderedPx += slicePx
            pageIndex++
          }
        }
      }
      if (pageIndex === 0) { toast.error('Could not capture the report. Please try again.'); return }
      pdf.save(pdfFileName)
      toast.success(`PDF downloaded successfully! (${pageIndex} pages)`)
      window.scrollTo(prevScrollX, prevScrollY)
    } catch (err) {
      console.error('PDF export failed:', err)
      const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
      toast.error(`PDF generation failed: ${message}`)
      alert(`PDF Error: ${message}\nCheck console for details`)
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  const handleChange = (e) => {
    const target = e.target;
    const { name, type, value, files, checked } = target;
    if (!name) return;
    if (type === 'file') { setFormData((prev) => ({ ...prev, [name]: files?.[0] || null })); return; }
    if (type === 'checkbox') { setFormData((prev) => ({ ...prev, [name]: checked })); return; }
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'TotalFairMarketValue') {
        const v = parseFloat(value) || 0;
        updated.ForcedSaleValue = v > 0 ? (v * 0.8).toFixed(2) : '';
      }
      if (name === 'TotalFairMarketValues') {
        const v = parseFloat(value) || 0;
        updated.ForcedSaleValue = v > 0 ? (v * 0.8).toFixed(2) : '';
      }
      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;
        const totalValue = sbua * adoptedRate;
        updated.TotalValue = sbua > 0 && adoptedRate > 0 ? totalValue.toFixed(2) : '0';
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTV = sbua > 0 && adoptedRate > 0 ? totalValue : (parseFloat(prev.TotalValue) || 0);
        const fmv = newTV + additionalsCost;
        updated.TotalFairMarketValue = (newTV > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }
      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;
        const fmv = totalValue + additionalsCost;
        updated.TotalFairMarketValue = (totalValue > 0 || additionalsCost > 0) ? fmv.toFixed(2) : '0';
        if (parseFloat(updated.TotalFairMarketValue) > 0) {
          updated.ForcedSaleValue = (parseFloat(updated.TotalFairMarketValue) * 0.8).toFixed(2);
        }
      }
      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;
        const tlv = (landPlotArea * recommendedRate) + specialAmenities;
        updated.TotalLandValue = (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) ? tlv.toFixed(2) : '0';
      }
      // ── (A) Description table: Amount = Area × Rate ───────────────────────
      const smfgValPairs = [
        ['SMFG_Land_Area', 'SMFG_Land_Rate', 'SMFG_Land_Amt'],
        ['SMFG_GF_Area', 'SMFG_GF_Rate', 'SMFG_GF_Amt'],
        ['SMFG_FF_Area', 'SMFG_FF_Rate', 'SMFG_FF_Amt'],
        ['SMFG_SF_Area', 'SMFG_SF_Rate', 'SMFG_SF_Amt'],
        ['SMFG_Composite_Area', 'SMFG_Composite_Rate', 'SMFG_Composite_Amt'],
      ];
      smfgValPairs.forEach(([aKey, rKey, vKey]) => {
        if (name === aKey || name === rKey) {
          const aRaw = name === aKey ? value : prev[aKey];
          const rRaw = name === rKey ? value : prev[rKey];
          const hasInput = (aRaw !== '' && aRaw != null) || (rRaw !== '' && rRaw != null);
          const a = parseFloat(aRaw) || 0;
          const r = parseFloat(rRaw) || 0;
          updated[vKey] = hasInput ? (a * r).toFixed(2) : '';
        }
      });

      // ── (A) Total = sum of all 5 Amount fields ────────────────────────────
      const smfgAmtKeys = ['SMFG_Land_Amt','SMFG_GF_Amt','SMFG_FF_Amt','SMFG_SF_Amt','SMFG_Composite_Amt'];
      if (smfgAmtKeys.includes(name) || smfgValPairs.some(([a,r]) => name===a||name===r)) {
        const total = smfgAmtKeys.reduce((sum, k) => sum + (parseFloat(updated[k] ?? prev[k]) || 0), 0);
        updated.SMFG_Total_Amt = total.toFixed(2);
        // cascade: Market Value (A+B) = Total + Amenities
        const amenities = parseFloat(updated.AdditionalCosts ?? prev.AdditionalCosts) || 0;
        const fmv = total + amenities;
        updated.TotalFairMarketValues = fmv.toFixed(2);
        updated.ForcedSaleValue = (fmv * 0.8).toFixed(2);
      }

      // ── AdditionalCosts changed → recalc Market Value & Forced Sale ───────
      if (name === 'AdditionalCosts') {
        const total = parseFloat(updated.SMFG_Total_Amt ?? prev.SMFG_Total_Amt) || 0;
        const amenities = parseFloat(value) || 0;
        const fmv = total + amenities;
        updated.TotalFairMarketValues = fmv.toFixed(2);
        updated.ForcedSaleValue = (fmv * 0.8).toFixed(2);
      }

      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const aba = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const cc = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;
        updated.Totalvalue = (aba > 0 || cc > 0) ? (aba * cc).toFixed(2) : '0';
      }
      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setFormData((prev) => ({ ...prev, [name]: reader.result })); };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = (photoName) => {
    setFormData((prev) => ({ ...prev, [photoName]: null }));
  };

  // Extract values from formData
  const nameOfvaluationAgency = formData.nameOfvaluationAgency || '';
  const dateOfTechnicalInitiation = formData.dateOfTechnicalInitiation || '';
  const applicantsName = formData.applicantsName || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const stateName = formData.stateName || '';
  const mainLocality = formData.mainLocality || '';
  const subLocality = formData.subLocality || '';
  const Streetonwhichpropertyislocated = formData.Streetonwhichpropertyislocated || '';
  const NearestLandmark = formData.NearestLandmark || '';
  const Pincode = formData.Pincode || '';
  const OccupationStatus = formData.OccupationStatus || '';
  const PropertyUsage = formData.PropertyUsage || '';
  const PropertyIdentifiable = formData.PropertyIdentifiable || '';
  const PropertyDemarcatedSeparatly = formData.PropertyDemarcatedSeparatly || '';
  const PropertyIdentifiedThrough = formData.PropertyIdentifiedThrough || '';
  const CityTownVillage = formData.CityTownVillage || '';
  const RoofConstruction = formData.RoofConstruction || '';
  const TypeOfStructure = formData.TypeOfStructure || '';
  const NoOfFloors = formData.NoOfFloors || '';
  const LocatedOnFloor = formData.LocatedOnFloor || '';
  const ExternalFinishing = formData.ExternalFinishing || '';
  const TypesOfFlooring = formData.TypesOfFlooring || '';
  const PresentAge = formData.PresentAge || '';
  const FuturePhysicalLife = formData.FuturePhysicalLife || '';
  const Latitude = formData.Latitude || '';
  const Longitude = formData.Longitude || '';
  const InfrastructureInArea = formData.InfrastructureInArea || '';
  const ClassOfLocality = formData.ClassOfLocality || '';
  const TypeOfRoad = formData.TypeOfRoad || '';
  const WidthOfRoad = formData.WidthOfRoad || '';
  const Propertyareaiscommunitydominatedare = formData.Propertyareaiscommunitydominatedare || '';
  const DistanceFromBusStop = formData.DistanceFromBusStop || '';
  const DistanceFromMainMarket = formData.DistanceFromMainMarket || '';
  const DistanceFromRailwayStation = formData.DistanceFromRailwayStation || '';
  const PropertyFallsUnderSeismicZone = formData.PropertyFallsUnderSeismicZone || '';
  const PropertyFallsUnderFloodZone = formData.PropertyFallsUnderFloodZone || '';
  const PropertyFallsUnderCycloneZone = formData.PropertyFallsUnderCycloneZone || '';
  const PropertyFallsInCRZone = formData.PropertyFallsInCRZone || '';
  const DegreeOfRiskAssociated = formData.DegreeOfRiskAssociated || '';
  const AnyRiskOfDemolition = formData.AnyRiskOfDemolition || '';
  const BoundariesMatching = formData.BoundariesMatching || '';
  const ReasonForNonMatching = formData.ReasonForNonMatching || '';
  const LegalAreaEast = formData.LegalAreaEast || '';
  const LegalAreaWest = formData.LegalAreaWest || '';
  const LegalAreaNorth = formData.LegalAreaNorth || '';
  const LegalAreaSouth = formData.LegalAreaSouth || '';
  const LegalTotalArea = formData.LegalTotalArea || '';
  const ActualAreaEast = formData.ActualAreaEast || '';
  const ActualAreaWest = formData.ActualAreaWest || '';
  const ActualAreaNorth = formData.ActualAreaNorth || '';
  const ActualAreaSouth = formData.ActualAreaSouth || '';
  const ActualTotalArea = formData.ActualTotalArea || '';
  const LayoutplanDetails = formData.LayoutplanDetails || '';
  const BuildingSanctionApprovedPlanDetails = formData.BuildingSanctionApprovedPlanDetails || '';
  const CommencementCertificate = formData.CommencementCertificate || '';
  const CompletionCertificate = formData.CompletionCertificate || '';
  const OtherDocuments = formData.OtherDocuments || '';
  const OwnershipDocuments = formData.OwnershipDocuments || '';
  const PropertyOwner = formData.PropertyOwner || '';
  const IfPlansNotAvailable = formData.IfPlansNotAvailable || '';
  const LandPlotArea = formData.LandPlotArea || '';
  const AdoptableBuiltUpArea = formData.AdoptableBuiltUpArea || '';
  const ConstructionCost = formData.ConstructionCost || '';
  const RecommendedRate = formData.RecommendedRate || '';
  const Totalvalue = formData.Totalvalue || '';
  const TotalConstructionValue = formData.TotalConstructionValue || '';
  const SpecialAmenities = formData.SpecialAmenities || '';
  const AdditionalCosts = formData.AdditionalCosts || '';
  const AdditionalsCost = formData.AdditionalsCost || '';
  const TotalLandValue = formData.TotalLandValue || '';
  const TotalFairMarketValue = formData.TotalFairMarketValue || '';
  const TotalFairMarketValues = formData.TotalFairMarketValues || '';
  const TotalFairMarketValuePresent = formData.TotalFairMarketValuePresent || '';
  const TotalRealizableValue = formData.TotalRealizableValue || '';
  const TotalForcedDistressedValue = formData.TotalForcedDistressedValue || '';
  const TotalForcedDistressedValuePresent = formData.TotalForcedDistressedValuePresent || '';
  const TotalForcedDistressedValuePresents = formData.TotalForcedDistressedValuePresents || '';
  const TotalForcedDistressedValuecomplete = formData.TotalForcedDistressedValuecomplete || '';
  const SBUA = formData.SBUA || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';
  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';
  const PercentageCompletion = formData.PercentageCompletion || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandValue = formData.LandValue || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
  // --- New unique fields for previously duplicated inputs ---
  const smfgTypeOfProperty = formData.smfgTypeOfProperty || '';
  const smfgAddressAsPerActualSite = formData.smfgAddressAsPerActualSite || '';
  const valuationDoneBefore = formData.valuationDoneBefore || '';
  const occupantName = formData.occupantName || '';
  const occupiedSince = formData.occupiedSince || '';
  const relationWithApplicant = formData.relationWithApplicant || '';
  const noOfUnitPerFloor = formData.noOfUnitPerFloor || '';
  const noOfLiftsSmfg = formData.noOfLiftsSmfg || '';
  const noOfRooms = formData.noOfRooms || '';
  const floorArea = formData.floorArea || '';
  const totalArea = formData.totalArea || '';
  const carpetAreaOfActual = formData.carpetAreaOfActual || '';
  const remarksOnView = formData.remarksOnView || '';
  const interiorsExteriors = formData.interiorsExteriors || '';
  const layoutStatus = formData.layoutStatus || '';
  const municipalCorporationName = formData.municipalCorporationName || '';
  const distanceFromVillageLimits = formData.distanceFromVillageLimits || '';
  const basicAmenitiesSmfg = formData.basicAmenitiesSmfg || '';
  const marketability = formData.marketability || '';
  const totalActualSqFt = formData.totalActualSqFt || '';
  const totalPermissibleSqFt = formData.totalPermissibleSqFt || '';
  const saleableSqFt = formData.saleableSqFt || '';
  const compositeExtraCoverage = formData.compositeExtraCoverage || '';
  const typeOfMasonry = formData.typeOfMasonry || '';
  const smfgRefNo = formData.smfgRefNo || '';
  const smfgApplicantsName = formData.smfgApplicantsName || '';

  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={quickStyles.quickAccessNav}>
        <h3 className={quickStyles.navTitle}>Quick Access Tools</h3>
        <div className={quickStyles.quickAccessButtons}>
          <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.gmail}`} title="Open Gmail">
            <span className={quickStyles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.whatsapp}`} title="Open WhatsApp">
            <span className={quickStyles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maps}`} title="Open Google Maps">
            <span className={quickStyles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.chatgpt}`} title="Open ChatGPT">
            <span className={quickStyles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a href="https://eASR.igrmaharashtra.gov.in/" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.esar}`} title="Maharashtra eSAR Rates">
            <span className={quickStyles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maharera}`} title="MahaRERA Search Project">
            <span className={quickStyles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button type="button" onClick={() => setShowCalculator(!showCalculator)} className={`${quickStyles.quickAccessBtn} ${quickStyles.calculator}`} title="Stage Calculator">
            <span className={quickStyles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={quickStyles.calculatorModal}>
          <div className={quickStyles.calculatorModalContent}>
            <button className={quickStyles.closeCalculator} onClick={() => setShowCalculator(false)} type="button">
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}

      {Object.keys(formData).length === 0 && (
        <div style={{ backgroundColor: '#fff3cd', border: '2px solid #ffc107', padding: '20px', margin: '20px 0', borderRadius: '8px', color: '#856404' }}>
          <h2 style={{ margin: '0 0 10px 0', color: '#856404' }}>⚠️ No Form Data Received</h2>
          <p style={{ margin: '5px 0', color: '#856404' }}>The form was submitted without any data. Please go back and fill out the form before submitting.</p>
          <p style={{ margin: '5px 0', fontSize: '14px', color: '#856404' }}>Debug: formData has {Object.keys(formData).length} fields</p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
          style={{ marginRight: '10px', backgroundColor: '#28a745', color: 'white', padding: '12px 24px', border: 'none', borderRadius: '6px', fontSize: '16px', fontWeight: '600', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.6 : 1 }}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button onClick={handleDownloadPdf} disabled={isDownloadingPdf} className={styles.downloadBtn}>
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>

      <div
        ref={reportRef}
        data-pdf-root="smfgIndiaCredit"
        style={{
          position: 'relative',
          ...(formData.firmBackgroundLogo && {
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            backgroundAttachment: 'fixed'
          })
        }}
      >
        {formData.firmBackgroundLogo && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none', overflow: 'hidden', backgroundImage: `url(${formData.firmBackgroundLogo})`, backgroundPosition: 'center center', backgroundRepeat: 'no-repeat', backgroundSize: '50%', opacity: 0.15, filter: 'blur(3px)' }} />
        )}

        <table className={styles.reportTable}>
          <caption style={{ backgroundColor: 'white', padding: '0', border: '1px' }}>
            <div style={{ border: '2px solid black', padding: '8px', backgroundColor: 'white' }}>
              <div style={{ border: '4px solid #1a1a2e', borderRadius: '0px', overflow: 'hidden', backgroundColor: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                <div style={{ background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 40%, #e94560 100%)', height: '8px', width: '100%' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 28px', background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)', gap: '20px' }}>
                 
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '52px', fontWeight: '900', color: '#1a1a2e', letterSpacing: '4px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', lineHeight: 1.1 }}>SHRIKRISHNA</div>
                    <div style={{ fontSize: '32px', fontWeight: '400', color: '#e94560', letterSpacing: '6px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', marginTop: '4px' }}>CONSULTANCY</div>
                    <div style={{ width: '80%', height: '2px', background: 'linear-gradient(90deg, transparent, #e94560, transparent)', margin: '10px auto' }} />
                    <div style={{ fontSize: '14px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '15px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>
                <div style={{ background: 'linear-gradient(90deg, #e94560 0%, #16213e 60%, #1a1a2e 100%)', height: '5px', width: '100%' }} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan={16} ><name> VALUATION REPORT</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='branchNameId'>Branch name/ID :</label></th>
            <th colSpan="4"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='transactionType'>Type of Case :</label></th>
            <th colSpan="4"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='dateOfTechnicalInitiation'>Date of Initiation :</label></th>
            <th colSpan="3"><input type='text' name='dateOfTechnicalInitiation' id='dateOfTechnicalInitiation' value={dateOfTechnicalInitiation} onChange={handleChange} /></th>
            <th colSpan={2}><label htmlFor='dateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="3"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange} /></th>
            <th colSpan={2}><label htmlFor='dateOfReportRelease'>Date of Report release :</label></th>
            <th colSpan="3"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange} /></th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='personMetAtSiteName'>Name of the person met at a site :</label></th>
            <th colSpan="4"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange} /><br /></th>

            <th colSpan={4}><label htmlFor='contactNoForPersonMet'>Contact No for person met :</label></th>
            <th colSpan="4"><input type='number' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='proposalIdApplicationNo'>Loan A/c No :</label></th>
            <th colSpan="12"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange} /></th>
          </tr>
          <tr><th colSpan="16"><name>BASIC DETAILS  :</name></th></tr>
          <tr>
            <th><label for='1'>1</label></th>
            <th colSpan={3}><label htmlFor='applicantsName'>Applicant/s Name/s :</label></th>
            <th colSpan="12"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th ><label for='2'>2</label></th>
            <th colSpan={3}><label htmlFor='currentOwnerSellerName'>Name of the Owner :</label></th>
            <th colSpan="12"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='3'>3</label></th>
            <th colSpan={4}><label htmlFor='typeOfProperty'>Type of Property :</label></th>
            <th colSpan="4"><input list="TypeofPropertyList" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofPropertyList'>
                <option value="Flat" /><option value="Bungalow" /><option value="Row House" /><option value="Duplex" />
                <option value="Shop" /><option value="Godown" /><option value="Office" /><option value="Industrial" />
                <option value="Plot" /><option value="Under-Construction" />
              </datalist></th>
            <th colSpan={3}><label htmlFor="PropertyUsage">Property Usage :</label></th>
            <th colSpan="4"><input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential" /><option value="Shop" /><option value="Gowdown" /><option value="Office" />
                <option value="Industrial" /><option value="Plot" /><option value="Commercial" />
              </datalist></th>
          </tr>

          <tr><th rowSpan={4}><label for='4'>4</label></th> </tr>
          <tr><th colSpan={4}><label htmlFor='addressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="11"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange} /></th></tr>

          <tr>
            <th colSpan={4}><label htmlFor='NearestLandmark'>Nearest Landmark :</label></th>
            <th colSpan="11"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange} /></th></tr>


          <tr><th colSpan={4}><label htmlFor='addressAsPerLegalDocuments'>Address as per Legal documenst :</label></th>
            <th colSpan="11"><input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange} /><br /></th></tr>

          <tr><th><label for='5'>5</label></th>
            <th colSpan={4}><label htmlFor='Latitude'>Latitude :</label></th>
            <th colSpan="4"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange} /></th>
            <th colSpan={3}><label htmlFor='Longitude'>Longitude :</label></th>
            <th colSpan="4"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange} /><br /></th></tr>

          <tr>
            <th rowSpan={1}><label for='6'>6</label></th>
            <th colSpan={5}><label htmlFor='valuationDoneBefore'>Has the valuator done valuation of this property before this? If yes, when, for whom? :</label></th>
            <th colSpan="10"><input list="ValuationDoneBeforeList" name='valuationDoneBefore' id='valuationDoneBefore' value={valuationDoneBefore} onChange={handleChange} />
              <datalist id="ValuationDoneBeforeList"><option value="Yes" /><option value="No" /></datalist><br /></th>
          </tr>
          </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={16}><label for='SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS:'>SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS:</label></th>
          </tr>
          <tr>
            <th><label for='7'>7</label></th>
            <th colSpan={3}><label htmlFor='BuildingSanctionApprovedPlanDetails'>Sanctioned plans verified with approval no :</label></th>
            <th colSpan="12"><input type='text' name='BuildingSanctionApprovedPlanDetails' id='BuildingSanctionApprovedPlanDetails' value={BuildingSanctionApprovedPlanDetails} onChange={handleChange} /><br /></th>
          </tr>
          
          <tr>
            <th ><label for='8'>8</label></th>
            <th colSpan={3}><label htmlFor='documentsProvided'>Property Documents verified (as per / tech initiation) :</label></th>
            <th colSpan="12"><input type='text' name='documentsProvided' id='documentsProvided' value={documentsProvided} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th ><label for='9'>9</label></th>
            <th colSpan={3}><label htmlFor="statusHolding">Ownership type/, Freehold / Lease hold  :</label></th>
            <th colSpan="12"><input list="StatusHoldingList" name='statusHolding' id='statusHolding' value={statusHolding} onChange={handleChange} />
              <datalist id="StatusHoldingList"><option value="Free Hold" /><option value="Lease Holding" /></datalist></th>
          </tr>
          
          <tr>
            <th><label for='10'>10</label></th>
            <th colSpan={3}><label htmlFor='IfPlansNotAvailable'>Construction as per approved Building plan/Bye Laws :</label></th>
            <th colSpan="12"><input type='text' name='IfPlansNotAvailable' id='IfPlansNotAvailable' value={IfPlansNotAvailable} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th ><label for='11'>11</label></th>
            <td colSpan={3}><label htmlFor='LayoutplanDetails'>Permissible usage allows as per master plans :</label></td>
            <td colSpan="12"><input type='text' name='LayoutplanDetails' id='LayoutplanDetails' value={LayoutplanDetails} onChange={handleChange} /><br /></td>
          </tr>
          <tr>
            <th><label for='12'>12</label></th>
            <th colSpan={3}><label htmlFor="AnyRiskOfDemolition">Is the property in demolition list, if yes Details :</label></th>
            <th colSpan="12"><input list="DemolitionRiskList" name='AnyRiskOfDemolition' id='AnyRiskOfDemolition' value={AnyRiskOfDemolition} onChange={handleChange} />
              <datalist id="DemolitionRiskList"><option value="YES" />
                <option value="NO" /></datalist><br /></th>
          </tr>

          <tr>
            <th rowSpan={6}><label for='13'>13</label></th>
            <th colSpan="15"><name>Boundaries as Per Documents & Site :</name></th>
          </tr>
          <tr></tr>

          <tr><th colSpan={3}><name>BOUNDARIES OF GPH NO. 48</name></th>
            <th colSpan={3}><name>EAST</name></th>
            <th colSpan={3}><name>WEST</name></th>
            <th colSpan={3}><name>NORTH</name></th>
            <th colSpan='3'><name>SOUTH</name></th></tr>

          <tr><th colSpan={3}><name>As per Documents/Plan :</name></th>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><th colSpan={3}><name>Actual at site :</name></th>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><td colSpan={3}><label htmlFor='BoundariesMatching'>Boundaries Matching :</label></td>
            <th colSpan="4"><input list='BoundariesMatchingList' type='text' name='BoundariesMatching' id='BoundariesMatching' value={BoundariesMatching} onChange={handleChange} />
              <datalist id="BoundariesMatchingList"><option value="Yes" /><option value="No" /></datalist></th>
            <td colSpan={3}><label htmlFor='ReasonForNonMatching'>If No,then reason theron :</label></td>
            <th colSpan="5"><input type='text' name='ReasonForNonMatching' id='ReasonForNonMatching' value={ReasonForNonMatching} onChange={handleChange} /></th></tr>

          <tr>
            <th rowSpan={4}><label for='14'>14</label></th>
            <th rowSpan={4} colSpan={2}><label for='Occupant'>Occupant</label></th>
            <th colSpan={3}><label htmlFor='OccupationStatus'>Vacant / Occupied :</label></th>
            <th colSpan="10"><input list="OccupationStatusList" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='OccupationStatusList'>
                <option value='Vacant' />
                <option value='Occupied' />
                <option value='Under-Construction' />
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='occupantName'>Name of Occupant :</label></th>
            <th colSpan="10"><input type='text' name='occupantName' id='occupantName' value={occupantName} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3} ><label htmlFor='occupiedSince'>Occupied Since (Year/Month) :</label></th>
            <th colSpan="10"><input type='text' name='occupiedSince' id='occupiedSince' value={occupiedSince} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='relationWithApplicant'>Relation with applicant :</label></th>
            <th colSpan="10"><input type='text' name='relationWithApplicant' id='relationWithApplicant' value={relationWithApplicant} onChange={handleChange} /><br /></th>
          </tr>
          </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th rowSpan={5}><label for='15'>15</label></th>
            <th rowSpan={5} colSpan={2}><label for='Building details'>Building details</label></th>
            <th colSpan={3}><label htmlFor='PropertyDemarcatedSeparatly'>Property Demarcation :</label></th>
            <th colSpan="10"><input list="PropertyDemarcatedSeparatlyList" name='PropertyDemarcatedSeparatly' id='PropertyDemarcatedSeparatly' value={PropertyDemarcatedSeparatly} onChange={handleChange} />
              <datalist id="PropertyDemarcatedSeparatlyList">
                <option value="Yes" />
                <option value="No" /></datalist><br />
            </th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='PropertyIdentifiedThrough'>Property Identified through :</label></th>
            <th colSpan="10"><input list='PropertyIdentifiedThroughList' name='PropertyIdentifiedThrough' id='PropertyIdentifiedThrough' value={PropertyIdentifiedThrough} onChange={handleChange} />
              <datalist id='PropertyIdentifiedThroughList'><option value='Person met at Site' /></datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor="TypeOfStructure">Type of Structure :</label></th>
            <th colSpan="3"><input list="TypeOfStructureList" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="TypeOfStructureList"><option value="RCC" />
                <option value="Load Bearing" />
                <option value="Steel Structure with bricks wall And AC Sheet roofing" />
              </datalist><br /></th>

            <th colSpan={3}><label htmlFor='LandPlotArea'>Land /plot Area (in Sq.ft.) :</label></th>
            <th colSpan="4"><input type='text' name='LandPlotArea' id='LandPlotArea' value={LandPlotArea} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor="NoOfFloors">No. of Floors  :</label></th>
            <th colSpan="3"><input list='NoOfFloorsList' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloorsList"><option value="Ground + one" /><option value="Ground + two" /><option value="Ground + Three" /></datalist></th>
            <th colSpan={3}><label htmlFor='LocatedOnFloor'>Floor Valued :</label></th>
            <th colSpan="4"><input type='number' name='LocatedOnFloor' id='LocatedOnFloor' value={LocatedOnFloor} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='noOfUnitPerFloor'>No of unit per floor :</label></th>
            <th colSpan="3"><input type='text' name='noOfUnitPerFloor' id='noOfUnitPerFloor' value={noOfUnitPerFloor} onChange={handleChange} /></th>
            <th colSpan={3}><label htmlFor='noOfLiftsSmfg'>No. of lifts :</label></th>
            <th colSpan="4"><input type='text' name='noOfLiftsSmfg' id='noOfLiftsSmfg' value={noOfLiftsSmfg} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th rowSpan={3}><label for='16'>16</label></th>
            <th rowSpan={3} colSpan={2}><label for='Unit details'>Unit details</label></th>
            <th colSpan={3}><label htmlFor='noOfRooms'>No. of rooms :</label></th>
            <th colSpan="10"><input type='text' name='noOfRooms' id='noOfRooms' value={noOfRooms} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th rowSpan={2} colSpan={2}><label for='Built-up Area / Super Built up area (Permissible Area)'>Built-up Area / Super Built up area (Permissible Area)</label></th>
            <th colSpan={3}><label htmlFor='floorArea'>FLOOR AREA :</label></th>
            <th colSpan="8"><input type='text' name='floorArea' id='floorArea' value={floorArea} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='totalArea'>TOTAL AREA :</label></th>
            <th colSpan="8"><input type='text' name='totalArea' id='totalArea' value={totalArea} onChange={handleChange} /></th>
          </tr> 
          <tr>

            <th rowSpan={2}><label for='16'>16</label></th>
            <th rowSpan={2} colSpan={2}><label for='Unit details'>Unit details</label></th>
            <th colSpan={3}><label htmlFor='carpetAreaOfActual'>Carpet area (Of Actual Area) :</label></th>
            <th colSpan="10"><input type='text' name='carpetAreaOfActual' id='carpetAreaOfActual' value={carpetAreaOfActual} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='remarksOnView'>Remarks on view from property :</label></th>
            <th colSpan="10"><input type='text' name='remarksOnView' id='remarksOnView' value={remarksOnView} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th ><label for='17'>17</label></th>
            <th colSpan={3}><label htmlFor="ExternalFinishing">Quality of construction, Excellent / Good/ Average :</label></th>
            <th colSpan="4"><input list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList"><option value="Average" /><option value="Fair" /><option value="Good" /><option value="Very Good" /><option value="Under-Construction" /></datalist></th>
            <th colSpan={4}><label htmlFor="interiorsExteriors">Interiors / Exteriors, Excellent / Good / Average :</label></th>
            <th colSpan="4"><input list="InteriorsExteriorsList" name='interiorsExteriors' id='interiorsExteriors' value={interiorsExteriors} onChange={handleChange} />
              <datalist id="InteriorsExteriorsList"><option value="Average" /><option value="Fair" /><option value="Good" /><option value="Very Good" /><option value="Under-Construction" /></datalist></th>
          </tr>
          <tr>
            <th ><label for='18'>18</label></th>
            <th colSpan={3}><label htmlFor='PresentAge'>Age of the property :</label></th>
            <th colSpan="4"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual life  :</label></th>
            <th colSpan="4"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th rowSpan={4}><label for='19'>19</label></th>
            <th rowSpan={4} colSpan={2}><label for='Location'>Location</label></th>
            <th colSpan={3}><label htmlFor='smfgTypeOfProperty'>Type of Property :</label></th>
            <th colSpan="10"><input list="SmfgTypeofPropertyList" name='smfgTypeOfProperty' id='smfgTypeOfProperty' value={smfgTypeOfProperty} onChange={handleChange} />
              <datalist id='SmfgTypeofPropertyList'>
                <option value="Flat" /><option value="Bungalow" /><option value="Row House" /><option value="Duplex" />
                <option value="Shop" /><option value="Godown" /><option value="Office" /><option value="Industrial" />
                <option value="Plot" /><option value="Under-Construction" />
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor="ClassOfLocality">Class of Locality :</label></th>
            <th colSpan="10"><input list="ClassOfLocalityList" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="ClassOfLocalityList"><option value="High-end Class" /><option value="Upper-Mid-end Class" /><option value="Mid-end Class" /><option value="Lower Class" /></datalist><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor="layoutStatus">Layout is (Developed/Developing / Under Developed) :</label></th>
            <th colSpan="10"><input list="LayoutStatusList" name='layoutStatus' id='layoutStatus' value={layoutStatus} onChange={handleChange} />
              <datalist id="LayoutStatusList">
                <option value="Developed" />
                <option value="Developing" />
                <option value="Under Developed" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='DistanceFromMainMarket'>Proximity to civic amenities/public transport(KM) :</label></th>
            <th colSpan="10"><input type='text' name='DistanceFromMainMarket' id='DistanceFromMainMarket' value={DistanceFromMainMarket} onChange={handleChange} /></th>
          </tr>
          
          <tr>
            <th rowSpan={2}><label for='20'>20</label></th>
            <th colSpan={3}><label htmlFor="isthepropertywithinmunicipalLimit">Property within Municipal/Panchayat/ Village Limits '</label></th>
            <th colSpan="4"><input list="MunicipalLimitList" name='isthepropertywithinmunicipalLimit' id='isthepropertywithinmunicipalLimit' value={formData.isthepropertywithinmunicipalLimit ?? ''} onChange={handleChange} />
              <datalist id="MunicipalLimitList">
                <option value="Municipal" />
                <option value="Panchayat/" />
                <option value="Village Limits /" />

              </datalist><br /></th>

            <th colSpan={4}><label htmlFor="municipalCorporationName">Name of Municipal Corporation/ Panchayat /Village Limits '</label></th>
            <th colSpan="4"><input type='text' name='municipalCorporationName' id='municipalCorporationName' value={municipalCorporationName} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='distanceFromVillageLimits'>Distance from Village Limits (If not falling under Village Limit)  :</label></th>
            <th colSpan="12"><input type='text' name='distanceFromVillageLimits' id='distanceFromVillageLimits' value={distanceFromVillageLimits} onChange={handleChange} /></th>
          </tr>
          </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th ><label for='21'>21</label></th>
            <th colSpan={3}><label htmlFor="TypeOfRoad">Site/Road Access, Concrete/Bitumen/WBM/ Mud :</label></th>
            <th colSpan="4"><input list="TypeOfRoadList" name='TypeOfRoad' id='TypeOfRoad' value={TypeOfRoad} onChange={handleChange} />
              <datalist id="TypeOfRoadList"><option value="Concrete" />
                <option value="Bitumen" />
                <option value="WBM" />
                <option value="Mud" />
              </datalist></th>

            <th colSpan={4}> <label htmlFor='basicAmenitiesSmfg'>Availability of basic amenities (Water, Sewer, Electrical, Road) :</label></th>
            <th colSpan="4"><input list="BasicAmenitiesSmfgList" name='basicAmenitiesSmfg' id='basicAmenitiesSmfg' value={basicAmenitiesSmfg} onChange={handleChange} />
              <datalist id="BasicAmenitiesSmfgList"><option value='Available' />
                <option value='Not Available' />
              </datalist></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='22'>22</label></th>
            <th colSpan={3}><label htmlFor="marketability">Marketability, Good/Fair/Average :</label></th>
            <th colSpan="4"><input list="MarketabilityList" name='marketability' id='marketability' value={marketability} onChange={handleChange} />
              <datalist id="MarketabilityList"><option value="Average" /><option value="Fair" /><option value="Good" /><option value="Very Good" /></datalist></th>
            <th colSpan={4}><label htmlFor='electricityGasConnectionNo'>Electricity/Gas Connection No.:</label></th>
            <th colSpan="4"><input type='text' name='electricityGasConnectionNo' id='electricityGasConnectionNo' value={formData.electricityGasConnectionNo ?? ''} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th ><label for='23'>23</label></th>
            <th colSpan={15}><label for='Floor Wise Area (In Sqft.)'>Floor Wise Area (In Sqft.)</label></th>
          </tr>
          <tr>
            <th colSpan={2}><label for='Area’s'>Area’s</label></th>
            <th colSpan={2} ><label for='Base'>Base.</label></th>
            <th colSpan={2}><label for='Stilt '>Stilt </label></th>
            <th colSpan={2}><label for='Ground '>Ground </label></th>
            <th colSpan={2}><label for='First '>First </label></th>
            <th colSpan={2}><label for='Second'>Second</label></th>
            <th colSpan={2}><label for='Third'>Third</label></th>
            <th colSpan={2}><label for='Forth/above'>Forth/above</label></th>
          </tr>
          <tr>
            <th colSpan={2}><label for='Forth/above'>Actual</label></th>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th rowSpan={1} colSpan={2}><label for='Forth/above'>Permissible</label></th>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th rowSpan={1} colSpan={2}><label for='Forth/above'>Extra Coverage(in %)</label></th>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='2'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
              
          <tr><th colSpan={3}><label htmlFor="DegreeOfRiskAssociated">Risk of demolition :</label></th>
            <th colSpan="13"><input list="DegreeOfRiskList" name='DegreeOfRiskAssociated' id='DegreeOfRiskAssociated' value={DegreeOfRiskAssociated} onChange={handleChange} />
              <datalist id="DegreeOfRiskList"><option value="Low" />
                <option value="High" /></datalist></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='totalActualSqFt'>Total Actual (In Sq.ft) :</label></th>
            <th colSpan="13"><input type='text' name='totalActualSqFt' id='totalActualSqFt' value={totalActualSqFt} onChange={handleChange} /><br /></th>
          </tr>
          
          <tr>
            <th colSpan={3}><label htmlFor='totalPermissibleSqFt'>Total Permissible (In Sq.ft):</label></th>
            <th colSpan="13"><input type='text' name='totalPermissibleSqFt' id='totalPermissibleSqFt' value={totalPermissibleSqFt} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='saleableSqFt'>Saleable (In Sq.ft) :</label></th>
            <th colSpan="13"><input type='text' name='saleableSqFt' id='saleableSqFt' value={saleableSqFt} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='compositeExtraCoverage'>Composite Extra Coverage's:</label></th>
            <th colSpan="13"><input type='text' name='compositeExtraCoverage' id='compositeExtraCoverage' value={compositeExtraCoverage} onChange={handleChange} /><br /></th>
          </tr>
          <tr>
            <th ><label for='24'>24</label></th>
            <th colSpan={15}><label for='(A) Description of Constructed Area and Rates'>(A) Description of Constructed Area and Rates</label></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>Description :</label></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>Area :</label></th>
            <th colSpan={5}><label htmlFor='requestedFrom'>Rate (in Rs.):</label></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>Amount (in Rs.):</label></th>

          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>(A)Land Value:</label></th>
            <td colSpan='4'><input type="text" name='SMFG_Land_Area' placeholder='Area' className={styles.input} value={formData.SMFG_Land_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan='5'><input type="text" name='SMFG_Land_Rate' placeholder='Rate (in Rs.)' className={styles.input} value={formData.SMFG_Land_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan='4'><input type="text" name='SMFG_Land_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_Land_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>Construction Value (G.FSq.ft) :</label></th>
            <td colSpan='4'><input type="text" name='SMFG_GF_Area' placeholder='Area' className={styles.input} value={formData.SMFG_GF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan='5'><input type="text" name='SMFG_GF_Rate' placeholder='Rate (in Rs.)' className={styles.input} value={formData.SMFG_GF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan='4'><input type="text" name='SMFG_GF_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_GF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>Construction Value (F.F Sq.ft) :</label></th>
            <td colSpan='4'><input type="text" name='SMFG_FF_Area' placeholder='Area' className={styles.input} value={formData.SMFG_FF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan='5'><input type="text" name='SMFG_FF_Rate' placeholder='Rate (in Rs.)' className={styles.input} value={formData.SMFG_FF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan='4'><input type="text" name='SMFG_FF_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_FF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>Construction Value (S.F Sq.ft) :</label></th>
            <td colSpan='4'><input type="text" name='SMFG_SF_Area' placeholder='Area' className={styles.input} value={formData.SMFG_SF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan='5'><input type="text" name='SMFG_SF_Rate' placeholder='Rate (in Rs.)' className={styles.input} value={formData.SMFG_SF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan='4'><input type="text" name='SMFG_SF_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_SF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='requestedFrom'>Composite Value (in case of Flat) :</label></th>
            <td colSpan='4'><input type="text" name='SMFG_Composite_Area' placeholder='Area' className={styles.input} value={formData.SMFG_Composite_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan='5'><input type="text" name='SMFG_Composite_Rate' placeholder='Rate (in Rs.)' className={styles.input} value={formData.SMFG_Composite_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan='4'><input type="text" name='SMFG_Composite_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_Composite_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>Total</name></th>
            <td colSpan={4}></td>
            <td colSpan={5}></td>
            <td colSpan='4'><input type="text" name='SMFG_Total_Amt' placeholder='Auto' className={styles.input} value={formData.SMFG_Total_Amt ?? ''} readOnly style={{backgroundColor:'#fffbe6', fontWeight:'bold', color:'#b45309'}} /></td>
          </tr>
          </table>
              <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={4}><label htmlFor='requestedFrom'>Stage of construction :</label></th>
            <th colSpan={5}> <label htmlFor='requestedFrom'>Completed % :</label></th>
            <th colSpan={7}><label htmlFor='requestedFrom'>Recommended %:</label></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='requestedFrom'>Foundation/Plinth Level:</label></th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='7'><input type="text" placeholder='' className={styles.input} /></td>

          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='requestedFrom'>Lintel/Column/Brick work</label></th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='7'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='requestedFrom'>Roof/Slab Level :</label></th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='7'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='requestedFrom'>Plastering/Flooring/Finishes & Fixtures Level :</label></th>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='7'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='deliveryAgency'>% Completed :</label></th>
            <th colSpan="13"><input type='text' name='deliveryAgency' id='deliveryAgency' value={deliveryAgency} onChange={handleChange} /><br /></th></tr>
          <tr>
            <th colSpan={16}><label htmlFor='requestedFrom'>(B)Value of Extra Amenities</label></th>
          </tr>
          <tr>
            <th colSpan={5}><label htmlFor='requestedFrom'>Car Parking (if any)</label></th>
            <th colSpan={7}><label htmlFor='requestedFrom'>Interiors</label></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>Others</label></th>
          </tr>
          <tr>
            <td colSpan='5'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='7'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          
          <tr>
            <th colSpan={3}><label htmlFor='AdditionalCosts'>Total Amenities charges (in Rs.) :</label></th>
            <th colSpan="13"><input type='text' name='AdditionalCosts' id='AdditionalCosts' value={AdditionalCosts} onChange={handleChange} /><br /></th>
          </tr>
          
          <tr><th colSpan={3}><label htmlFor='TotalFairMarketValues'> Market Value of Property as on date of After Completion Valuation (in Rs.) (A+B) :</label></th>
            <th colSpan="13"><input type='text' name='TotalFairMarketValues' id='TotalFairMarketValues' value={formData.TotalFairMarketValues ?? ''} readOnly style={{backgroundColor:'#fffbe6', fontWeight:'bold', color:'#b45309'}} /></th></tr>
          <tr>
            <th colSpan={3}><label htmlFor='TotalRealizableValue'>Final Market Value as on date (If UC) as per stage of construction :</label></th>
            <th colSpan="13"><input type='text' name='TotalRealizableValue' id='TotalRealizableValue' value={TotalRealizableValue} onChange={handleChange} /><br /></th></tr>
            

          <tr>
            <th colSpan={3}><label htmlFor='ForcedSaleValue'>Forced Sale Value (in Rs.):</label></th>
            <th colSpan="13"><input type='text' name='ForcedSaleValue' id='ForcedSaleValue' value={formData.ForcedSaleValue ?? ''} readOnly style={{backgroundColor:'#f0f4ff', fontWeight:'bold', color:'#1d4ed8'}} /></th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='GovernmentGuidelineLand'>Circle/Govt. approved Rate (in Rs.) :</label></th>
            <th colSpan="13"><input type='text' name='GovernmentGuidelineLand' id='GovernmentGuidelineLand' value={GovernmentGuidelineLand} onChange={handleChange} /></th>
          </tr>
           
          <tr>
            <th colSpan={3}><label htmlFor='AverageRental'>Approx. Rentals in case of 100% complete property (in Rs.) :</label></th>
            <th colSpan="13"><input type='text' name='AverageRental' id='AverageRental' value={AverageRental} onChange={handleChange} /><br /></th></tr>

          <tr>
            <th colSpan={2}><label htmlFor="RoofConstruction">Roof Construction :</label></th>
            <th colSpan="3"><input list="RoofConstructionList" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="RoofConstructionList"><option value="RCC" /><option value="Load Bearing" /><option value="Under-Construction" /></datalist></th>

            <th colSpan={3}><label htmlFor="typeOfMasonry">Type of masonry(Brick/Stone / Concrete) :</label></th>
            <th colSpan="3"><input list="TypeOfMasonryList" name='typeOfMasonry' id='typeOfMasonry' value={typeOfMasonry} onChange={handleChange} />
              <datalist id="TypeOfMasonryList"><option value="Brick" />
                <option value="Stone" />
                <option value="Concrete" /></datalist></th>

            <th colSpan={2}><label htmlFor="TypesOfFlooring">Types of flooring :</label></th>
            <th colSpan="3"><input list="TypesOfFlooringList" name='TypesOfFlooring' id='TypesOfFlooring' value={TypesOfFlooring} onChange={handleChange} />
              <datalist id="TypesOfFlooringList"><option value="Vitrified" /><option value="Granite" /><option value="Marble" /><option value="Italian Marble Flooring" /><option value="Mosaic tile" /><option value="Kota" /></datalist><br /></th>
          </tr>
           </table>
          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th colSpan={16}><label htmlFor='requestedFrom'>FLOOR WISE DETAILS OF USAGE OF PROPERTY:</label></th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>FLOOR:</label></th>
            <th colSpan={3}><label htmlFor='requestedFrom'>USAGE:</label></th>
            <th colSpan={3}><label htmlFor='requestedFrom'>UNITS:</label></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>IF TENANTED, YR OF CURRENT TENANCY </label></th>
            <th colSpan={4}><label htmlFor='requestedFrom'>RENTAL ASSESSEMENT </label></th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>Basement </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>Ground </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>First  </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>Second  </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>Third </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor='requestedFrom'>4th/above </label></th>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='3'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan='4'><input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr><th colSpan="16"><name>Remarks/Observation :</name></th></tr>
          {[1, 2, 3, 4, 5].map(n => (
            <tr key={n}>
              <th colSpan={2}><label htmlFor={`Remark${n}`}>Remark {n} :</label></th>
              <th colSpan={14}>
                <input type="text" id={`Remark${n}`} name={`remark${n}`} list={`Remark${n}List`} value={formData[`remark${n}`] || ''} onChange={handleChange} />
                <datalist id={`Remark${n}List`}>
                  <option value="Subjected property 2BHK Residential flat in floor No 2" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II, Commencement Certificate, Approved Drawing plan" />
                  <option value="Unit number, Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                </datalist>
                <br />
              </th>
            </tr>
          ))}
          

          <tr><td colSpan={2}><name>Declartion :</name></td>
            <td colSpan="14"><p>
              1.The property is physically inspected by our Engineer/Representative.<br></br>
              2.We have no direct/indirect interest in the property valued.<br></br>
              3.The information furnished above is true & correct to the best of our knowledge and belief and takes account information and or document submitted or shown to us by the client.<br></br>
              4.The ownership papers/sale deeds may please be verified at your end to ascertain the right title & area.<br></br>
              5.The fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. The client is free to obtain other independent opinions on the same. The fair market value of such properties/localities may increase or decrease depending on the future market conditions and scenarios. This report does not certify or confirm any ownership or title of the property that has been valued.<br></br>
              <br></br>
              <br></br>
              <br></br>
              <br></br>
              (Authorized Signature)
            </p><br /></td></tr>

          <tr>
            <th colSpan={2}><label htmlFor='smfgRefNo'>Ref No.  :</label></th>
            <th colSpan="14"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange} /></th>
          </tr>

          <tr>
            <th colSpan={2}><label htmlFor='smfgApplicantsName'>Applicant/s Name/s :</label></th>
            <th colSpan="14"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange} /></th>
          </tr>

          <tr><th colSpan={2}><label htmlFor='smfgAddressAsPerActualSite'>Address as per actual at site :</label></th>
            <th colSpan="14"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange} /></th>
          </tr></table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>


          

          <tr><td colSpan="16">
            <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
            {formData.Uploadphotosatelitemap ? (
              <div>
                <img src={formData.Uploadphotosatelitemap} alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'} style={{ maxWidth: '100%', height: 'auto', marginTop: '10px' }} />
                <button type="button" onClick={() => handleDeletePhoto('Uploadphotosatelitemap')} className={styles.deletePhotoButton}>Delete Photo</button>
              </div>
            ) : (<><label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label><input type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} /></>)}
            <br />
          </td></tr></table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          
          <tr><td colSpan="16"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          {[
            ['UploadphotoHall', 'Hall'], ['UploadphotoKichen', 'Kitchen'],
            ['UploadphotoBedroom', 'Bedroom'], ['UploadphotoOtherRoom', 'Other Room']
          ].reduce((rows, item, idx) => {
            if (idx % 2 === 0) rows.push([]);
            rows[rows.length - 1].push(item);
            return rows;
          }, []).map((pair, ri) => (
            <tr key={ri}>
              {pair.map(([key, label]) => (
                <td colSpan="8" key={key}>
                  <name>{formData[`${key}_label`] || label}:</name>
                  {formData[key] ? (
                    <div>
                      <img src={formData[key]} alt={formData[`${key}_label`] || label} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                      <button type="button" onClick={() => handleDeletePhoto(key)} className={styles.deletePhotoButton}>Delete Photo</button>
                    </div>
                  ) : (<><label htmlFor={key}>Upload photo {label}:</label><input type='file' name={key} id={key} onChange={handleFileChange} /></>)}
                </td>
              ))}
            </tr>
          ))}</table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>


          {[
            ['UploadphotoOtherPhoto', 'Other Photo'], ['UploadphotoExternalPhoto', 'External Photo'],
            ['UploadphotoFrontSite', 'Front Site'], ['UploadphotoRoadSite', 'Road Site']
          ].reduce((rows, item, idx) => {
            if (idx % 2 === 0) rows.push([]);
            rows[rows.length - 1].push(item);
            return rows;
          }, []).map((pair, ri) => (
            <tr key={ri}>
              {pair.map(([key, label]) => (
                <th colSpan="8" key={key}>
                  <name>{formData[`${key}_label`] || label}:</name>
                  {formData[key] ? (
                    <div>
                      <img src={formData[key]} alt={formData[`${key}_label`] || label} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                      <button type="button" onClick={() => handleDeletePhoto(key)} className={styles.deletePhotoButton}>Delete Photo</button>
                    </div>
                  ) : (<><label htmlFor={key}>Upload photo {label}:</label><input type='file' name={key} id={key} onChange={handleFileChange} /></>)}
                </th>
              ))}
            </tr>
          ))}</table>


          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          

          <tr>
            <th colSpan="8">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithProperty} alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (<><label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label><input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} /></>)}
            </th>
            <th colSpan="8">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img src={formData.UploadphotoSelfieWithPerson} alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'} data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }} />
                  <button type="button" onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')} className={styles.deletePhotoButton}>Delete Photo</button>
                </div>
              ) : (<><label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label><input type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} /></>)}
            </th>
          </tr>

        </table>
      </div>
    </div>
  )
}
